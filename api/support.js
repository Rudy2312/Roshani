const crypto = require("node:crypto");
const { loadDb, saveDb, addNotification, addActivity } = require("./_lib/store");
const { getSessionUser, readBody, sendJson } = require("./_lib/auth");
const { checkRateLimit, validateOrigin, sanitizePlainText } = require("./_lib/security");

const ALLOWED_STATUSES = new Set([
  "Open",
  "In Progress",
  "Waiting for Response",
  "Resolved",
  "Closed",
]);

function generateId(prefix) {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}

function sanitizeTicketForNonAdmin(ticket) {
  if (!ticket || typeof ticket !== "object") return ticket;
  const { internalNotes, ...rest } = ticket;
  return rest;
}

function isAdminUser(user) {
  return String(user && user.role ? user.role : "").toLowerCase() === "admin";
}

function notifyAdmins(db, title, message) {
  const admins = (db.users || []).filter(
    (u) => u && u.id && String(u.role || "").toLowerCase() === "admin" && u.status !== "Blocked"
  );
  admins.forEach((admin) => {
    addNotification(db, admin.id, title, message);
  });
}

async function runWithCasRetry(req, mutateFn, maxAttempts = 3) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const db = await loadDb();
    const user = getSessionUser(req, db);
    if (!user) {
      return { status: 401, body: { error: "Authentication required." } };
    }
    db.lms = db.lms && typeof db.lms === "object" ? db.lms : {};
    db.lms.supportTickets = Array.isArray(db.lms.supportTickets) ? db.lms.supportTickets : [];

    const outcome = mutateFn(db, user);
    if (outcome.error) {
      return { status: outcome.status, body: { error: outcome.error } };
    }

    try {
      await saveDb(db, { syncTables: [] });
      return { status: outcome.status || 200, body: outcome.body };
    } catch (err) {
      if (err && err.code === "CONFLICT" && attempt < maxAttempts) {
        continue;
      }
      if (err && err.code === "CONFLICT") {
        return {
          status: 409,
          body: { error: "Support ticket update conflicted with a concurrent change. Please retry." },
        };
      }
      throw err;
    }
  }
  return { status: 409, body: { error: "Support ticket update conflicted. Please retry." } };
}

module.exports = async function handler(req, res) {
  try {
    const method = String(req.method || "GET").toUpperCase();

    if (method === "GET") {
      const db = await loadDb();
      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 401, { error: "Authentication required." }, req);

      const allTickets = Array.isArray(db.lms && db.lms.supportTickets) ? db.lms.supportTickets : [];
      if (isAdminUser(user)) {
        return sendJson(res, 200, { ok: true, tickets: allTickets }, req);
      }
      const ownTickets = allTickets
        .filter((t) => t && typeof t === "object" && t.ownerId && t.ownerId === user.id)
        .map(sanitizeTicketForNonAdmin);
      return sendJson(res, 200, { ok: true, tickets: ownTickets }, req);
    }

    if (method !== "POST" && method !== "PATCH") {
      return sendJson(res, 405, { error: "Method not allowed." }, req);
    }

    const originCheck = validateOrigin(req);
    if (!originCheck.ok) return sendJson(res, 403, { error: originCheck.error }, req);

    const rl = await checkRateLimit(req, res, "support-write", { max: 30, windowMs: 5 * 60 * 1000 });
    if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
    if (!rl.allowed) {
      return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
    }

    let body;
    try {
      body = await readBody(req, 64 * 1024);
    } catch (parseErr) {
      return sendJson(
        res,
        parseErr && parseErr.message === "Payload too large" ? 413 : 400,
        { error: parseErr && parseErr.message ? parseErr.message : "Invalid request body." },
        req
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return sendJson(res, 400, { error: "Invalid request payload." }, req);
    }

    if (method === "POST") {
      const subject = sanitizePlainText(body.subject, 200);
      const message = sanitizePlainText(body.message, 4000);
      if (!subject || !message) {
        return sendJson(res, 400, { error: "Subject and message are required." }, req);
      }

      const ticketId = generateId("TKT");
      const msgId = generateId("MSG");

      const result = await runWithCasRetry(req, (db, user) => {
        const nowIso = new Date().toISOString();
        const senderRole = String(user.role || "student").toLowerCase();
        const senderName = sanitizePlainText(user.name || user.email || "User", 120) || "User";

        const ticket = {
          id: ticketId,
          ownerId: user.id,
          studentEmail: String(user.email || ""),
          role: senderRole,
          submittedBy: senderName,
          subject,
          message,
          createdAt: nowIso,
          updatedAt: nowIso,
          status: "Open",
          messages: [
            {
              id: msgId,
              senderId: user.id,
              senderName,
              senderRole,
              message,
              timestamp: nowIso,
            },
          ],
        };

        db.lms.supportTickets = [ticket, ...db.lms.supportTickets];
        notifyAdmins(db, `New support ticket: ${subject}`, `${senderName} (${senderRole}) • ${ticketId}`);
        addActivity(db, user, "SUPPORT_TICKET_OPENED", `${ticketId} • ${subject}`);

        return {
          status: 201,
          body: {
            ok: true,
            ticket: isAdminUser(user) ? ticket : sanitizeTicketForNonAdmin(ticket),
          },
        };
      });

      return sendJson(res, result.status, result.body, req);
    }

    // PATCH
    const ticketId = sanitizePlainText(body.ticketId || body.id, 100);
    if (!ticketId) {
      return sendJson(res, 400, { error: "Ticket ID is required." }, req);
    }

    const replyText = sanitizePlainText(body.message !== undefined ? body.message : body.reply, 4000);
    const hasStatus = body.status !== undefined;
    const requestedStatus = hasStatus ? sanitizePlainText(body.status, 40) : "";
    if (hasStatus && !ALLOWED_STATUSES.has(requestedStatus)) {
      return sendJson(res, 400, { error: "Invalid ticket status." }, req);
    }
    const hasInternalNotes = body.internalNotes !== undefined;
    const internalNotesValue = hasInternalNotes ? sanitizePlainText(body.internalNotes, 4000) : undefined;
    const msgId = generateId("MSG");

    const result = await runWithCasRetry(req, (db, user) => {
      const idx = db.lms.supportTickets.findIndex((t) => t && t.id === ticketId);
      if (idx === -1) {
        return { status: 404, error: "Support ticket not found." };
      }

      const existing = db.lms.supportTickets[idx];
      const admin = isAdminUser(user);

      if (!admin) {
        if (!existing.ownerId || existing.ownerId !== user.id) {
          return { status: 403, error: "You do not have permission to access this support ticket." };
        }
        if (!replyText) {
          return { status: 400, error: "Reply message is required." };
        }
      } else {
        if (!replyText && !hasStatus && !hasInternalNotes) {
          return { status: 400, error: "Provide a reply, status, or internal note to update." };
        }
      }

      const nowIso = new Date().toISOString();
      const baseMessages = Array.isArray(existing.messages) ? existing.messages : [];
      const senderRole = String(user.role || "student").toLowerCase();
      const senderName = sanitizePlainText(user.name || user.email || (admin ? "Admin" : "User"), 120) || "User";

      const nextMessages = replyText
        ? [
            ...baseMessages,
            {
              id: msgId,
              senderId: user.id,
              senderName,
              senderRole,
              message: replyText,
              timestamp: nowIso,
            },
          ]
        : baseMessages;

      let nextStatus = existing.status || "Open";
      if (admin) {
        if (hasStatus) nextStatus = requestedStatus;
      } else if (existing.status === "Resolved" || existing.status === "Closed") {
        nextStatus = "Open";
      }

      const updatedTicket = {
        ...existing,
        status: nextStatus,
        updatedAt: nowIso,
        messages: nextMessages,
      };

      if (admin && hasInternalNotes) {
        if (internalNotesValue) updatedTicket.internalNotes = internalNotesValue;
        else delete updatedTicket.internalNotes;
      }

      db.lms.supportTickets[idx] = updatedTicket;

      if (admin) {
        if (updatedTicket.ownerId && (replyText || (hasStatus && requestedStatus !== existing.status))) {
          const detail = replyText
            ? `Admin replied • Status: ${nextStatus}`
            : `Status updated to ${nextStatus}`;
          addNotification(db, updatedTicket.ownerId, `Support ticket updated: ${updatedTicket.id}`, detail);
        }
        addActivity(db, user, "SUPPORT_TICKET_UPDATED", `${updatedTicket.id} → ${nextStatus}`);
      } else {
        const reopened = nextStatus === "Open" && (existing.status === "Resolved" || existing.status === "Closed");
        notifyAdmins(
          db,
          reopened ? `Ticket reopened: ${updatedTicket.subject}` : `Ticket reply: ${updatedTicket.subject}`,
          `${senderName} (${senderRole}) • ${updatedTicket.id}`
        );
        addActivity(db, user, "SUPPORT_TICKET_REPLY", `${updatedTicket.id} • Reply by ${senderName}`);
      }

      return {
        status: 200,
        body: {
          ok: true,
          ticket: admin ? updatedTicket : sanitizeTicketForNonAdmin(updatedTicket),
        },
      };
    });

    return sendJson(res, result.status, result.body, req);
  } catch (err) {
    console.error("Support API error:", err);
    if (err.status === 503) return sendJson(res, 503, { error: "Service temporarily unavailable. Please try again." }, req);
    return sendJson(res, 500, { error: "Internal server error." }, req);
  }
};
