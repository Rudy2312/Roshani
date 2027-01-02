const crypto = require("crypto");
const nodemailer = require("nodemailer");
const { loadDb, saveDb, addNotification, addActivity } = require("./_lib/store");
const { readBody, sendJson } = require("./_lib/auth");
const { checkRateLimit, validateOrigin, sanitizePlainText } = require("./_lib/security");

const ALLOWED_ENQUIRY_FIELDS = [
  "name",
  "person",
  "email",
  "phone",
  "company",
  "course",
  "courseSlug",
  "courseCategory",
  "service",
  "serviceSlug",
  "category",
  "enquiryType",
  "req",
  "mode",
  "subject",
  "message",
  "msg",
  "notes",
  "preferredDate",
  "participants",
  "consent",
  "source",
];

module.exports = async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      return sendJson(res, 405, { error: "Method not allowed" }, req);
    }

    const originCheck = validateOrigin(req);
    if (!originCheck.ok) {
      return sendJson(res, 403, { error: originCheck.error }, req);
    }

    const rl = await checkRateLimit(req, res, "enquiries", { max: 10, windowMs: 15 * 60 * 1000 });
    if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
    if (!rl.allowed) {
      return sendJson(res, 429, { error: `Too many enquiries submitted. Please wait ${rl.retryAfterSeconds}s.` }, req);
    }

    let body;
    try {
      body = await readBody(req, 32 * 1024);
    } catch (parseErr) {
      return sendJson(res, parseErr.message === "Payload too large" ? 413 : 400, { error: parseErr.message }, req);
    }

    const db = await loadDb();
    const type = sanitizePlainText(body.type || "general", 40) || "general";
    const rawData = body.data && typeof body.data === "object" && !Array.isArray(body.data) ? body.data : body;
    const email = sanitizePlainText(rawData.email, 254).toLowerCase();

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return sendJson(res, 400, { error: "Valid email required." }, req);
    }

    const cleanData = { email };
    for (const field of ALLOWED_ENQUIRY_FIELDS) {
      if (field === "email") continue;
      if (rawData[field] !== undefined && rawData[field] !== null) {
        cleanData[field] = sanitizePlainText(
          rawData[field],
          field === "message" || field === "msg" || field === "notes" ? 2000 : 200
        );
      }
    }

    if (type === "newsletter") {
      cleanData.subject = cleanData.subject || "Roshani Newsletter Subscription";
      cleanData.service = cleanData.service || "Newsletter";
      cleanData.source = cleanData.source || "blogs";

      db.newsletterSubscribers = Array.isArray(db.newsletterSubscribers) ? db.newsletterSubscribers : [];
      const existingSub = db.newsletterSubscribers.find(
        (sub) => String(sub && sub.email ? sub.email : "").toLowerCase() === email
      );
      if (existingSub) {
        return sendJson(res, 200, {
          alreadySubscribed: true,
          subscriber: existingSub,
          message: "You are already subscribed to receive emails from Roshani Technologies.",
        }, req);
      }

      const subscriber = {
        id: "nl-" + crypto.randomBytes(6).toString("hex"),
        email,
        name: cleanData.name || "",
        source: cleanData.source,
        status: "active",
        subscribedAt: new Date().toISOString(),
      };
      db.newsletterSubscribers.unshift(subscriber);

      const entry = {
        id: "enq-" + crypto.randomBytes(6).toString("hex"),
        type: "newsletter",
        data: cleanData,
        createdAt: subscriber.subscribedAt,
      };
      db.enquiries = db.enquiries || [];
      db.enquiries.unshift(entry);

      (db.users || [])
        .filter((u) => u.role === "admin")
        .forEach((adm) =>
          addNotification(
            db,
            adm.id,
            "New newsletter subscriber",
            `${cleanData.name ? `${cleanData.name} (${email})` : email} subscribed from Blogs`
          )
        );

      addActivity(db, null, "Subscribed to newsletter", email);
      await saveDb(db);

      return sendJson(res, 201, {
        enquiry: entry,
        subscriber,
        message: "Subscribed! You will now receive all emails and updates from Roshani Technologies.",
      }, req);
    }

    const entry = {
      id: "enq-" + crypto.randomBytes(6).toString("hex"),
      type,
      data: cleanData,
      createdAt: new Date().toISOString(),
    };

    db.enquiries = db.enquiries || [];
    db.enquiries.unshift(entry);

    (db.users || [])
      .filter((u) => u.role === "admin")
      .forEach((adm) =>
        addNotification(
          db,
          adm.id,
          "New enquiry received",
          `${type} enquiry from ${cleanData.name || cleanData.company || email}`
        )
      );

    addActivity(db, null, `Submitted ${type} enquiry`, email);
    await saveDb(db);

    if (process.env.SMTP_HOST || process.env.NODE_ENV === "production") {
      try {
        const port = Number(process.env.SMTP_PORT || 465);
        const transport = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port,
          secure: port === 465,
          requireTLS: port !== 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
          connectionTimeout: 8000,
          socketTimeout: 12000,
        });
        await transport.sendMail({
          from: process.env.SMTP_USER,
          to: "sales@roshani.net",
          replyTo: { name: "", address: email },
          subject: "New Roshani website enquiry",
          text: Object.entries(cleanData).map(([key, value]) => `${key}: ${value}`).join("\n"),
        });
      } catch (mailError) {
        console.error("Enquiry email failed", entry.id, mailError.code || "SMTP error");
      }
    }

    return sendJson(res, 201, {
      enquiry: entry,
      message: "Thank you. Your enquiry has been received by Roshani Technologies.",
    }, req);
  } catch (err) {
    console.error("Enquiries API error:", err);
    if (err.status === 503) return sendJson(res, 503, { error: "Service temporarily unavailable. Please try again." }, req);
    return sendJson(res, 500, { error: "Internal server error." }, req);
  }
};
