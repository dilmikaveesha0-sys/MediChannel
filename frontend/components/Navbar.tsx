"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthUser, NotificationItem } from "@/lib/types";
import { apiFetch, authFetch } from "@/lib/api";
import { createStompClient, fetchWsToken, safeJsonParse } from "@/lib/ws";

export default function Navbar({ user }: { user: AuthUser | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);

  useEffect(() => {
    if (!user?.authenticated || user.role !== "CUSTOMER") return;

    let active = true;
    apiFetch<NotificationItem[]>("/patient/notifications")
      .then((list) => {
        if (!active) return;
        setNotifications(list);
        setUnreadCount(list.filter((n) => !n.isRead).length);
      })
      .catch(() => {});

    let stompClient: ReturnType<typeof createStompClient> | null = null;
    fetchWsToken().then((token) => {
      if (!active || !token) return;
      stompClient = createStompClient(token, (client) => {
        client.subscribe("/user/queue/notifications", (msg) => {
          const item = safeJsonParse<NotificationItem>(msg);
          if (item) {
            setNotifications((prev) => [item, ...prev]);
            setUnreadCount((c) => c + 1);
          }
        });
      });
    });

    return () => {
      active = false;
      stompClient?.deactivate();
    };
  }, [user?.authenticated, user?.role]);

  async function handleLogout() {
    await authFetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function markAllRead() {
    await apiFetch("/patient/notifications/read-all", { method: "PUT" });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }

  const portalLink =
    user?.role === "ADMIN"
      ? { href: "/admin", label: "Admin Portal" }
      : user?.role === "MANAGER"
      ? { href: "/manager", label: "Manager Portal" }
      : user?.role === "DOCTOR"
      ? { href: "/doctor", label: "Doctor Portal" }
      : user?.role === "CUSTOMER"
      ? { href: "/patient", label: "My Appointments" }
      : null;

  return (
    <header className="anim-nav sticky top-0 z-40 border-b border-[#28311F]/10 bg-[#EEF0E4]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        {/* Left: Sun mark SVG + MediChannel */}
        <Link href="/" className="flex items-center gap-2.5">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="text-[#28311F]"
          >
            <circle cx="14" cy="14" r="5" fill="currentColor" />
            <line x1="14" y1="2" x2="14" y2="5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <line x1="14" y1="22.5" x2="14" y2="26" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <line x1="2" y1="14" x2="5.5" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <line x1="22.5" y1="14" x2="26" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <line x1="5.5" y1="5.5" x2="8" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <line x1="20" y1="20" x2="22.5" y2="22.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <line x1="22.5" y1="5.5" x2="20" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <line x1="8" y1="20" x2="5.5" y2="22.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <div>
            <span className="font-editorial text-xl font-semibold tracking-tight text-[#28311F]">
              MediChannel
            </span>
            <span className="hidden text-[11px] font-medium text-[#535E49] sm:block">
              Lanka Care Hospital
            </span>
          </div>
        </Link>

        {/* Center links */}
        <nav className="hidden items-center gap-5 text-sm font-medium text-[#535E49] md:flex">
          <Link
            href="/"
            className={`transition hover:text-[#28311F] ${
              pathname === "/" ? "font-semibold text-[#28311F]" : ""
            }`}
          >
            Home
          </Link>
          <span className="text-[#28311F]/25">·</span>
          <Link href="/#doctors-directory" className="transition hover:text-[#28311F]">
            Doctors
          </Link>
          <span className="text-[#28311F]/25">·</span>
          <Link href="/#sessions-search" className="transition hover:text-[#28311F]">
            Sessions
          </Link>
          <span className="text-[#28311F]/25">·</span>
          <Link
            href="/about"
            className={`transition hover:text-[#28311F] ${
              pathname === "/about" ? "font-semibold text-[#28311F]" : ""
            }`}
          >
            About Us
          </Link>
          <span className="text-[#28311F]/25">·</span>
          <Link href="/#notices-section" className="transition hover:text-[#28311F]">
            Notices
          </Link>
          {portalLink && (
            <>
              <span className="text-[#28311F]/25">·</span>
              <Link
                href={portalLink.href}
                className={`transition hover:text-[#28311F] ${
                  pathname.startsWith(portalLink.href)
                    ? "font-semibold text-[#28311F]"
                    : ""
                }`}
              >
                {portalLink.label}
              </Link>
            </>
          )}
        </nav>

        {/* Right actions */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link
            href="/about"
            className={`rounded-full border border-[#28311F]/15 bg-white/60 px-3 py-1.5 text-xs font-semibold text-[#28311F] md:hidden ${
              pathname === "/about" ? "ring-1 ring-[#2C3A22]" : ""
            }`}
          >
            About Us
          </Link>
          {portalLink && (
            <Link
              href={portalLink.href}
              className="rounded-full bg-[#28311F]/10 px-3.5 py-1.5 text-xs font-semibold text-[#28311F] md:hidden"
            >
              {portalLink.label}
            </Link>
          )}

          {user?.authenticated && user.role === "CUSTOMER" && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifs((v) => !v)}
                className="relative rounded-full border border-[#28311F]/20 bg-white/70 px-3.5 py-2 text-xs font-semibold text-[#28311F] backdrop-blur hover:bg-white"
              >
                Alerts
                {unreadCount > 0 && (
                  <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2C3A22] px-1 text-[10px] font-bold text-[#EEF0E4]">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="glass-panel absolute right-0 mt-2 w-80 rounded-2xl p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between border-b border-[#28311F]/10 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#535E49]">
                      Live Alerts
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-xs font-semibold text-[#2C3A22] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#647058]">
                        No notifications yet
                      </p>
                    ) : (
                      notifications.slice(0, 12).map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl p-2.5 text-xs ${
                            n.isRead
                              ? "bg-white/50 text-[#535E49]"
                              : "bg-[#A9D18E]/35 font-medium text-[#28311F]"
                          }`}
                        >
                          <p>{n.message}</p>
                          <p className="mt-1 text-[10px] text-[#647058]">
                            {n.notificationType} •{" "}
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {user?.authenticated ? (
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full border border-[#28311F]/15 bg-white/60 px-3 py-1 text-xs font-semibold text-[#28311F] md:inline-block">
                {user.role}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="moss-pill rounded-full px-4 py-2 text-xs font-semibold shadow-sm"
              >
                Sign Out <span className="arrow-nudge">↗</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/register"
                className="rounded-full border border-[#28311F]/20 bg-white/65 px-4 py-2 text-xs font-semibold text-[#28311F] transition hover:bg-white"
              >
                Register
              </Link>
              <Link
                href="/login"
                className="moss-pill rounded-full px-4 py-2 text-xs font-semibold shadow-sm"
              >
                Sign In <span className="arrow-nudge">↗</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
