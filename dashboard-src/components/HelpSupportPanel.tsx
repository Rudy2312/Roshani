"use client";

import { useState } from "react";
import { RoleKey, SupportTicketItem } from "@/lib/lms-data";
import { useLmsStore } from "@/lib/lms-store";

interface HelpSupportPanelProps {
  role: RoleKey;
}

export default function HelpSupportPanel({ role }: HelpSupportPanelProps) {
  const { state, setState, logAudit, pushNotification } = useLmsStore();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [selectedTicket, setSelectedTicket] = useState<SupportTicketItem | null>(null);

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
      : role === "faculty"
        ? state.supportTickets.filter((t) => t.role === "faculty" || t.role === "student")
        : state.supportTickets.filter((t) => t.role === role);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    const newTicket: SupportTicketItem = {
      id: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
      role,
      submittedBy: senderName,
      subject: subject.trim(),
      message: message.trim(),
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      status: "Open",
    };
    setState((prev) => ({
      ...prev,
      supportTickets: [newTicket, ...prev.supportTickets],
    }));
    pushNotification("admin", `Support ticket: ${newTicket.subject}`, `${senderName} (${role})`);
    if (role === "student") {
      pushNotification("faculty", `Student support ticket: ${newTicket.subject}`, senderName);
    }
    logAudit("SUPPORT_TICKET_OPENED", `${newTicket.id} • ${newTicket.subject}`, senderName);
    setSubject("");
    setMessage("");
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
          <h2 className="text-sm font-bold text-[#003B3B]">Support Tickets</h2>
          {visibleTickets.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-4 text-xs text-[#244C3A]/75">
              No support tickets submitted yet.
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {visibleTickets.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 px-4 py-3"
                >
                  <div>
                    <div className="text-xs font-bold text-[#003B3B]">
                      {t.id} &middot; {t.subject}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                      {t.message} &middot; {t.submittedBy} &middot; {t.createdAt}
                    </div>
                    {t.adminNote && (
                      <div className="mt-1 text-[11px] font-semibold text-[#244C3A]">
                        Admin Reply: {t.adminNote}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedTicket(t)}
                      className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition hover:opacity-90 ${
                        t.status === "Resolved"
                          ? "bg-[#244C3A]/15 text-[#244C3A]"
                          : "bg-[#C96B50] text-[#FFFFFF]"
                      }`}
                    >
                      {t.status}
                    </button>
                    {role === "admin" && (
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            supportTickets: prev.supportTickets.map((item) =>
                              item.id === t.id
                                ? {
                                    ...item,
                                    status: item.status === "Resolved" ? "Open" : "Resolved",
                                  }
                                : item
                            ),
                          }))
                        }
                        className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#003B3B]"
                      >
                        Toggle Status
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setSelectedTicket(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <div className="border-b border-[#C9C4BA]/50 pb-3">
              <div className="text-[11px] font-semibold text-[#244C3A]/75">
                {selectedTicket.id} &middot; {selectedTicket.createdAt}
              </div>
              <h3 className="mt-0.5 text-base font-bold text-[#003B3B]">
                {selectedTicket.subject}
              </h3>
            </div>

            <div className="mt-4 space-y-3 text-xs text-[#003B3B]">
              <div className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-3">
                <div className="text-[11px] font-semibold text-[#244C3A]/75">
                  Submitted by {selectedTicket.submittedBy} ({selectedTicket.role})
                </div>
                <p className="mt-1.5 leading-relaxed text-[#003B3B]">
                  {selectedTicket.message}
                </p>
              </div>

              <div className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/40 p-3">
                <div className="text-[11px] font-semibold text-[#244C3A]">
                  Current State: {selectedTicket.status}
                </div>
                <div className="mt-1 text-[11px] text-[#244C3A]/80">
                  {selectedTicket.adminNote
                    ? `Admin Reply: ${selectedTicket.adminNote}`
                    : selectedTicket.status === "Resolved"
                      ? "This ticket has been marked as resolved."
                      : "Your request is open and awaiting review from the support team."}
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
