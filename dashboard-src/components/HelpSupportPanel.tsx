"use client";

import { useState } from "react";
import { RoleKey, SupportTicketItem, SupportTicketMessage, SupportTicketStatus } from "@/lib/lms-data";
import { useLmsStore } from "@/lib/lms-store";

interface HelpSupportPanelProps {
  role: RoleKey;
}

function generateRequestId(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 6).toUpperCase()
      : Math.random().toString(36).slice(2, 8).toUpperCase();
  return `TKT-${ts}-${rand}`;
}

function getTicketMessages(ticket: SupportTicketItem): SupportTicketMessage[] {
  if (Array.isArray(ticket.messages) && ticket.messages.length > 0) {
    return ticket.messages;
  }
  const initial: SupportTicketMessage[] = [
    {
      id: `${ticket.id}-init`,
      senderId: ticket.ownerId || ticket.role,
      senderName: ticket.submittedBy,
      senderRole: ticket.role,
      message: ticket.message,
      timestamp: ticket.createdAt,
    },
  ];
  if (ticket.adminNote) {
    initial.push({
      id: `${ticket.id}-legacy-admin`,
      senderId: "admin",
      senderName: "Admin",
      senderRole: "admin",
      message: ticket.adminNote,
      timestamp: ticket.updatedAt || ticket.createdAt,
    });
  }
  return initial;
}

function statusBadgeClass(status: SupportTicketStatus): string {
  switch (status) {
    case "Resolved":
      return "bg-[#244C3A]/15 text-[#244C3A]";
    case "Closed":
      return "bg-[#003B3B]/15 text-[#003B3B]";
    case "In Progress":
      return "bg-[#244C3A] text-[#FFFFFF]";
    case "Waiting for Response":
      return "bg-[#D99B52] text-[#FFFFFF]";
    default:
      return "bg-[#C96B50] text-[#FFFFFF]";
  }
}

export default function HelpSupportPanel({ role }: HelpSupportPanelProps) {
  const { state, setState, logAudit, pushNotification } = useLmsStore();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [ticketTab, setTicketTab] = useState<"active" | "history">("active");
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const controls = state.portalControls;
  const hasContactDetails = Boolean(
    controls.campusAddress.trim() || controls.supportEmail.trim() || controls.supportPhone.trim()
  );

  const deskTitle =
    role === "student"
      ? "Student Support Desk"
      : role === "faculty"
        ? "Faculty Support Desk"
        : "Operations Support Desk";

  const senderName =
    role === "student"
      ? state.studentProfile.name.trim() || "Student"
      : role === "faculty"
        ? state.facultyProfile.name.trim() || "Faculty"
        : state.adminProfile.name.trim() || "Admin";

  const visibleTickets =
    role === "admin"
      ? state.supportTickets
      : state.supportTickets.filter((t) => t.role === role);

  const activeTickets = visibleTickets.filter((t) => t.status !== "Closed");
  const historyTickets = visibleTickets.filter((t) => t.status === "Closed");
  const displayedTickets = ticketTab === "active" ? activeTickets : historyTickets;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    const nowLabel = new Date().toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const requestId = generateRequestId();
    const senderEmail =
      role === "student"
        ? state.studentProfile.email.trim()
        : role === "faculty"
          ? state.facultyProfile.email.trim()
          : "";
    const newTicket: SupportTicketItem = {
      id: requestId,
      studentEmail: senderEmail || undefined,
      role,
      submittedBy: senderName,
      subject: subject.trim(),
      message: message.trim(),
      createdAt: nowLabel,
      updatedAt: nowLabel,
      status: "Open",
      messages: [
        {
          id: `${requestId}-msg-1`,
          senderId: role,
          senderName,
          senderRole: role,
          message: message.trim(),
          timestamp: nowLabel,
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      supportTickets: [newTicket, ...prev.supportTickets],
    }));
    pushNotification("admin", `Support ticket: ${newTicket.subject}`, `${senderName} (${role}) • ${newTicket.id}`);
    logAudit("SUPPORT_TICKET_OPENED", `${newTicket.id} • ${newTicket.subject}`, senderName);
    setSubject("");
    setMessage("");
    setTicketTab("active");
    setExpandedTicketId(newTicket.id);
  };

  const handleReply = (ticket: SupportTicketItem) => {
    const draft = (replyDrafts[ticket.id] || "").trim();
    if (!draft) return;
    const nowLabel = new Date().toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const existingMessages = getTicketMessages(ticket);
    const newMsg: SupportTicketMessage = {
      id: `${ticket.id}-msg-${existingMessages.length + 1}-${Date.now().toString(36)}`,
      senderId: role,
      senderName,
      senderRole: role,
      message: draft,
      timestamp: nowLabel,
    };
    const shouldReopen =
      role !== "admin" && (ticket.status === "Resolved" || ticket.status === "Closed");

    setState((prev) => ({
      ...prev,
      supportTickets: prev.supportTickets.map((item) =>
        item.id === ticket.id
          ? {
              ...item,
              status: shouldReopen ? "Open" : item.status,
              updatedAt: nowLabel,
              messages: [...existingMessages, newMsg],
            }
          : item
      ),
    }));

    if (role === "admin") {
      pushNotification(ticket.role, `Support reply: ${ticket.subject}`, `${ticket.id} • Admin replied`);
    } else {
      pushNotification(
        "admin",
        shouldReopen ? `Ticket reopened: ${ticket.subject}` : `Ticket reply: ${ticket.subject}`,
        `${senderName} (${role}) • ${ticket.id}`
      );
    }
    logAudit("SUPPORT_TICKET_REPLY", `${ticket.id} • Reply by ${senderName}`, senderName);
    setReplyDrafts((prev) => ({ ...prev, [ticket.id]: "" }));
    if (shouldReopen) setTicketTab("active");
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
        <div className="border-b border-[#C9C4BA]/50 pb-4">
          <h1 className="text-lg font-bold text-[#003B3B]">Help &amp; Support</h1>
          <p className="text-xs text-[#244C3A]/75">{deskTitle}</p>
        </div>

        <div className={`mt-5 grid gap-5 ${hasContactDetails ? "lg:grid-cols-12" : ""}`}>
          {hasContactDetails && (
            <div className="space-y-3 lg:col-span-5">
              {controls.campusAddress.trim() && (
                <div className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4">
                  <div className="text-xs font-bold text-[#003B3B]">Campus Help Desk</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#244C3A]/85">
                    {controls.campusAddress}
                  </p>
                </div>
              )}
              {(controls.supportPhone.trim() || controls.supportEmail.trim()) && (
                <div className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4 text-xs">
                  <div className="font-bold text-[#003B3B]">Direct Support Contact</div>
                  <div className="mt-1 text-[#244C3A]/85">
                    {[controls.supportPhone.trim(), controls.supportEmail.trim()]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
              )}
            </div>
          )}

          <form
            className={`space-y-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/55 p-4 ${
              hasContactDetails ? "lg:col-span-7" : "max-w-2xl"
            }`}
            onSubmit={handleSubmit}
          >
            <div className="text-xs font-bold text-[#003B3B]">Raise Support Request</div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#003B3B]">Topic</label>
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter support topic"
                className="w-full rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#003B3B]">Details</label>
              <textarea
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your issue or request"
                className="w-full rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-[#244C3A] px-4 py-2 text-xs font-semibold text-[#FFFFFF] transition hover:bg-[#003B3B]"
            >
              Submit Ticket
            </button>
          </form>
        </div>

        <div className="mt-6 border-t border-[#C9C4BA]/50 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#003B3B]">Support Requests</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTicketTab("active")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  ticketTab === "active"
                    ? "bg-[#244C3A] text-[#FFFFFF]"
                    : "border border-[#C9C4BA] bg-[#FFFFFF] text-[#003B3B]"
                }`}
              >
                Active Requests ({activeTickets.length})
              </button>
              <button
                type="button"
                onClick={() => setTicketTab("history")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  ticketTab === "history"
                    ? "bg-[#244C3A] text-[#FFFFFF]"
                    : "border border-[#C9C4BA] bg-[#FFFFFF] text-[#003B3B]"
                }`}
              >
                History ({historyTickets.length})
              </button>
            </div>
          </div>
          {displayedTickets.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-4 text-xs text-[#244C3A]/75">
              {ticketTab === "active"
                ? "No active support requests."
                : "No closed support requests in history yet."}
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {displayedTickets.map((t) => {
                const thread = getTicketMessages(t);
                const isExpanded = expandedTicketId === t.id;
                const latestMsg = thread[thread.length - 1];
                return (
                  <div
                    key={t.id}
                    className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#003B3B]">
                          {t.id} &middot; {t.subject}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                          {latestMsg ? latestMsg.message : t.message} &middot; {t.submittedBy} &middot; {t.updatedAt || t.createdAt}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold ${statusBadgeClass(t.status)}`}
                        >
                          {t.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExpandedTicketId(isExpanded ? null : t.id)}
                          className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#003B3B]"
                        >
                          {isExpanded ? "Hide Conversation" : `Open (${thread.length})`}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 border-t border-[#C9C4BA]/50 pt-3 space-y-2">
                        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                          {thread.map((msg) => (
                            <div
                              key={msg.id}
                              className={`rounded-lg border px-3 py-2 text-xs ${
                                msg.senderRole === "admin"
                                  ? "border-[#244C3A]/30 bg-[#FFFFFF]"
                                  : "border-[#C9C4BA]/60 bg-[#F6F0E4]"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-[#244C3A]/80">
                                <span>
                                  {msg.senderName} ({msg.senderRole})
                                </span>
                                <span>{msg.timestamp}</span>
                              </div>
                              <div className="mt-1 text-[#003B3B] whitespace-pre-wrap">{msg.message}</div>
                            </div>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <input
                            type="text"
                            value={replyDrafts[t.id] || ""}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                            }
                            placeholder={
                              t.status === "Resolved" || t.status === "Closed"
                                ? "Reply to reopen this request..."
                                : "Write a follow-up message..."
                            }
                            className="flex-1 min-w-[200px] rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleReply(t)}
                            className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] transition hover:bg-[#003B3B]"
                          >
                            Send Reply
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
