"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { RoleKey } from "@/lib/lms-data";
import { useLmsStore } from "@/lib/lms-store";
import { BellIcon, GlobeIcon, HelpIcon, SearchIcon } from "./Icons";
import RubberSegment, { RubberSegmentItem } from "./RubberSegment";

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

interface DashboardShellProps {
  role: RoleKey;
  userName: string;
  userInitials: string;
  userSubtitle: string;
  sections: NavSection[];
  activeTab: string;
  onSelectTab: (id: string, fromLocation?: boolean) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  notifications?: string[];
  children: React.ReactNode;
}

const ROLE_LINKS: { key: RoleKey; label: string; href: string }[] = [
  { key: "student", label: "Student", href: "/student" },
  { key: "faculty", label: "Faculty", href: "/faculty" },
  { key: "admin", label: "Admin", href: "/admin" },
];

function getRoleHref(role: RoleKey): string {
  return ROLE_LINKS.find((item) => item.key === role)?.href || "/student";
}

function normalizeAuthRole(raw?: string): RoleKey {
  const val = String(raw || "student").trim().toLowerCase();
  if (val === "admin") return "admin";
  if (val === "faculty" || val === "trainer") return "faculty";
  return "student";
}

export default function DashboardShell({
  role,
  userName,
  userInitials,
  userSubtitle,
  sections,
  activeTab,
  onSelectTab,
  searchQuery,
  onSearchChange,
  notifications = [],
  children,
}: DashboardShellProps) {
  const { state } = useLmsStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [seenNotifCount, setSeenNotifCount] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const onSelectTabRef = useRef(onSelectTab);
  onSelectTabRef.current = onSelectTab;
  const controls = state.portalControls;

  useEffect(() => {
    let active = true;
    fetch("/api/auth", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (!data.authenticated || !data.user) {
          window.location.replace("/login");
          return;
        }
        const userRole = normalizeAuthRole(data.user.role);
        if (userRole !== role) {
          window.location.replace(`/dashboard${getRoleHref(userRole)}/`);
        }
      })
      .catch(() => {
        // Keep current view if offline
      });
    return () => {
      active = false;
    };
  }, [role]);

  const navigationItems: RubberSegmentItem[] = [
    ...sections.flatMap((section) =>
      section.items.map((item, idx) => ({
        id: item.id,
        label: item.label,
        icon: item.icon,
        badge: item.badge,
        sectionTitle: idx === 0 ? section.title : undefined,
      }))
    ),
    {
      id: "help",
      label: "Help & Support",
      icon: <HelpIcon className="h-4 w-4" />,
      sectionTitle: "Support",
    },
  ];

  const activeItemIndex = Math.max(
    0,
    navigationItems.findIndex((item) => item.id === activeTab)
  );
  const navigationIds = navigationItems.map((item) => item.id).join("\0");

  useEffect(() => {
    const validIds = new Set(navigationIds.split("\0"));
    const syncTabFromLocation = () => {
      const requestedTab = window.location.hash.slice(1);
      const defaultTab = navigationIds.split("\0")[0];
      onSelectTabRef.current(
        validIds.has(requestedTab) ? requestedTab : defaultTab,
        true
      );
    };

    syncTabFromLocation();
    window.addEventListener("popstate", syncTabFromLocation);
    window.addEventListener("hashchange", syncTabFromLocation);
    return () => {
      window.removeEventListener("popstate", syncTabFromLocation);
      window.removeEventListener("hashchange", syncTabFromLocation);
    };
  }, [navigationIds]);

  const selectNavigationItem = (index: number) => {
    const item = navigationItems[index];
    if (!item?.id) return;
    onSelectTab(item.id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#003B3B] text-[#FFFFFF] select-none">
      <div className="overflow-x-hidden overflow-y-auto px-3 py-4">
        {/* Brand (click logo to collapse/expand sidebar) */}
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label="Toggle sidebar"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`mb-4 flex w-full cursor-pointer items-center gap-3 px-2 py-1 text-left transition hover:opacity-95 ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#C9C4BA]/50 bg-[#FFFFFF] p-1 shadow-sm">
            <img
              src="/dashboard/roshani-logo.jpg"
              alt="Roshani Technologies Pvt. Ltd."
              className="h-full w-full object-contain"
            />
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13.5px] font-bold text-[#FFFFFF]">
                Roshani Technologies
              </div>
              <div className="text-[10px] font-semibold tracking-[0.12em] text-[#C9C4BA]">
                {controls.brandSubtitle.trim() || "LEARN. BUILD. LEAD."}
              </div>
            </div>
          )}
        </button>

        {/* Dashboard navigation */}
        <RubberSegment
          items={navigationItems}
          activeIndex={activeItemIndex}
          onChange={(_value, index) => selectNavigationItem(index)}
          vertical
          collapsed={collapsed}
          frame={false}
          thumbColor="#C96B50"
          textColor="#C9C4BA"
          activeTextColor="#FFFFFF"
          radius={999}
          inset={0}
          stretch={10}
          squash={7}
          speed={560}
          glide={0.72}
        />
      </div>

      {/* Footer Link */}
      {controls.showPublicWebsiteLink && controls.publicWebsiteUrl.trim() && (
        <div className="border-t border-[#C9C4BA]/20 px-3 py-3">
          <a
            href={controls.publicWebsiteUrl.trim()}
            target={controls.publicWebsiteUrl.trim().startsWith("http") ? "_blank" : undefined}
            rel={
              controls.publicWebsiteUrl.trim().startsWith("http")
                ? "noopener noreferrer"
                : undefined
            }
            title={collapsed ? "Main Website" : undefined}
            className={`flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-[13px] font-medium text-[#C9C4BA] transition hover:bg-[#244C3A] hover:text-[#FFFFFF] ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <GlobeIcon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Main Website</span>}
          </a>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F6F0E4] text-[#003B3B]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? "w-[74px]" : "w-[238px]"
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="h-full w-[250px]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#C9C4BA]/70 bg-[#FFFFFF]/95 px-4 py-2.5 backdrop-blur sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C9C4BA] bg-[#FFFFFF] text-[#003B3B] hover:bg-[#F6F0E4] lg:hidden"
            >
              &#9776;
            </button>
            {/* Search */}
            <div className="relative w-full max-w-sm">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#244C3A]/70">
                <SearchIcon className="h-3.5 w-3.5" />
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search courses, lectures, assignments..."
                className="w-full rounded-full border border-[#C9C4BA] bg-[#F6F0E4]/85 py-1.5 pr-3 pl-8 text-xs text-[#003B3B] placeholder:text-[#244C3A]/60 focus:border-[#244C3A] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>
          </div>

          {/* Right Controls: Active Role Badge + Bell + Avatar */}
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <div className="flex items-center rounded-full border border-[#C9C4BA] bg-[#F6F0E4] p-0.5 text-[11.5px]">
              <span className="rounded-full bg-[#244C3A] px-3 py-1 font-semibold text-[#FFFFFF] shadow-sm">
                {ROLE_LINKS.find((item) => item.key === role)?.label || "Student"}
              </span>
            </div>

            {/* Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => {
                    const next = !v;
                    if (next) setSeenNotifCount(notifications.length);
                    return next;
                  });
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-[#C9C4BA] bg-[#FFFFFF] text-[#003B3B] transition hover:bg-[#F6F0E4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#244C3A]/30"
              >
                <BellIcon className="h-4 w-4 shrink-0" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#C96B50]" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-3 shadow-xl">
                  <div className="mb-2 text-xs font-bold text-[#003B3B]">
                    Recent Notifications
                  </div>
                  {notifications.length === 0 ? (
                    <div className="rounded-xl bg-[#F6F0E4]/75 p-3 text-center text-[11.5px] text-[#244C3A]/75">
                      No notifications yet
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {notifications.map((msg, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-[#F6F0E4] p-2 text-[11.5px] text-[#003B3B]"
                        >
                          {msg}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Avatar */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-1.5 rounded-full border border-[#C9C4BA] bg-[#FFFFFF] py-0.5 pr-2 pl-0.5 transition hover:bg-[#F6F0E4]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#244C3A] text-[11px] font-bold text-[#FFFFFF]">
                  {userInitials}
                </span>
                <span className="hidden text-[11px] text-[#244C3A] sm:inline">&#9662;</span>
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-3 shadow-xl">
                  <div className="border-b border-[#C9C4BA]/60 pb-2">
                    <div className="text-xs font-bold text-[#003B3B]">{userName}</div>
                    <div className="text-[11px] text-[#244C3A]/80">{userSubtitle}</div>
                  </div>
                  <div className="mt-2 space-y-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        const profileIndex = navigationItems.findIndex(
                          (item) => item.id === "profile"
                        );
                        const helpIndex = navigationItems.findIndex(
                          (item) => item.id === "help"
                        );
                        selectNavigationItem(
                          profileIndex >= 0 ? profileIndex : helpIndex
                        );
                        setProfileOpen(false);
                      }}
                      className="block w-full rounded-lg px-2 py-1.5 text-left text-[#003B3B] hover:bg-[#F6F0E4]"
                    >
                      View Profile
                    </button>
                    <a
                      href="/"
                      onClick={() => setProfileOpen(false)}
                      className="block w-full rounded-lg px-2 py-1.5 text-left text-[#003B3B] hover:bg-[#F6F0E4]"
                    >
                      Main Website
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        setProfileOpen(false);
                        try {
                          await fetch("/api/auth", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "logout" }),
                          });
                        } catch {
                          // Ignore network error
                        }
                        window.location.href = "/";
                      }}
                      className="block w-full rounded-lg px-2 py-1.5 text-left font-semibold text-[#C96B50] hover:bg-[#F6F0E4]"
                    >
                      Log Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
