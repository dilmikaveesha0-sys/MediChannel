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
  const [mobileOpen, setMobileOpen] = useState(false);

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
    <header className="anim-nav sticky top-0 z-40 border-b border-[#13294B]/10 bg-[#EEF4FB]/85 backdrop-blur-md">
      {/* Mobile Header (< md): centered logo, left menu, right hotline & auth */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 md:hidden">
        <div className="flex flex-1 items-center justify-start">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#13294B]/20 bg-white/85 text-[#13294B] shadow-sm transition hover:bg-white"
          >
            {mobileOpen ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>

        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex shrink-0 items-center gap-1.5"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0 text-[#13294B]"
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
          <span className="font-editorial whitespace-nowrap text-lg font-semibold tracking-tight text-[#13294B]">
            MediChannel
          </span>
        </Link>

        <div className="flex flex-1 items-center justify-end gap-1.5">
          <a
            href="tel:+1122345678"
            aria-label="Call 24/7 hospital hotline +1122345678"
            className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#1D4ED8] bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-sm ring-2 ring-[#93C5FD]/80 sm:w-auto sm:gap-1.5 sm:px-3"
          >
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 animate-pulse rounded-full bg-[#4ADE80] shadow-[0_0_8px_#4ADE80] sm:static sm:h-2 sm:w-2" />
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="shrink-0 text-white"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span className="font-metrics hidden whitespace-nowrap text-xs font-bold tracking-wide text-white sm:inline">
              +1122345678
            </span>
          </a>

          {user?.authenticated ? (
            <button
              type="button"
              onClick={handleLogout}
              className="moss-pill shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-semibold shadow-sm"
            >
              Sign Out
            </button>
          ) : (
            <Link
              href="/login"
              className="moss-pill shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-semibold shadow-sm"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Desktop Header (>= md) */}
      <div className="mx-auto hidden max-w-7xl items-center justify-between gap-4 px-6 py-3.5 md:flex">
        {/* Left: Sun mark SVG + MediChannel */}
        <Link href="/" className="flex items-center gap-2.5">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="text-[#13294B]"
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
            <span className="font-editorial text-xl font-semibold tracking-tight text-[#13294B]">
              MediChannel
            </span>
            <span className="block text-[11px] font-medium text-[#476285]">
              Lanka Care Hospital
            </span>
          </div>
        </Link>

        {/* Center links */}
        <nav className="hidden items-center gap-3 text-sm font-medium text-[#476285] md:flex lg:gap-4">
          <Link
            href="/"
            className={`whitespace-nowrap transition hover:text-[#13294B] ${
              pathname === "/" ? "font-semibold text-[#13294B]" : ""
            }`}
          >
            Home
          </Link>
          <span className="text-[#13294B]/25">·</span>
          <Link
            href="/doctors"
            className={`whitespace-nowrap transition hover:text-[#13294B] ${
              pathname === "/doctors" ? "font-semibold text-[#13294B]" : ""
            }`}
          >
            Doctors
          </Link>
          <span className="text-[#13294B]/25">·</span>
          <Link
            href="/sessions"
            className={`whitespace-nowrap transition hover:text-[#13294B] ${
              pathname.startsWith("/sessions") ? "font-semibold text-[#13294B]" : ""
            }`}
          >
            Sessions
          </Link>
          <span className="text-[#13294B]/25">·</span>
          <Link
            href="/services"
            className={`whitespace-nowrap transition hover:text-[#13294B] ${
              pathname === "/services" ? "font-semibold text-[#13294B]" : ""
            }`}
          >
            Our Services
          </Link>
          <span className="text-[#13294B]/25">·</span>
          <Link
            href="/notices"
            className={`whitespace-nowrap transition hover:text-[#13294B] ${
              pathname === "/notices" ? "font-semibold text-[#13294B]" : ""
            }`}
          >
            Notices
          </Link>
          <span className="text-[#13294B]/25">·</span>
          <Link
            href="/about"
            className={`whitespace-nowrap transition hover:text-[#13294B] ${
              pathname === "/about" ? "font-semibold text-[#13294B]" : ""
            }`}
          >
            About Us
          </Link>
          {portalLink && (
            <>
              <span className="text-[#13294B]/25">·</span>
              <Link
                href={portalLink.href}
                className={`transition hover:text-[#13294B] ${
                  pathname.startsWith(portalLink.href)
                    ? "font-semibold text-[#13294B]"
                    : ""
                }`}
              >
                {portalLink.label}
              </Link>
            </>
          )}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href="tel:+1122345678"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1D4ED8] bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] px-2.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-[#2563EB]/30 ring-2 ring-[#93C5FD]/80 transition hover:-translate-y-0.5 hover:from-[#1D4ED8] hover:to-[#1E40AF] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            aria-label="Call 24/7 hospital hotline +1122345678"
          >
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#4ADE80] shadow-[0_0_8px_#4ADE80] sm:h-2.5 sm:w-2.5" />
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 sm:h-6 sm:w-6">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="text-white sm:h-4 sm:w-4"
              >
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </span>
            <span className="hidden text-xs font-medium text-[#DBEAFE] xl:inline">
              24/7 Hotline:
            </span>
            <span className="font-metrics text-xs font-bold tracking-wide text-white sm:text-sm">
              +1122345678
            </span>
          </a>

          {user?.authenticated && user.role === "CUSTOMER" && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifs((v) => !v)}
                className="relative rounded-full border border-[#13294B]/20 bg-white/70 px-3 py-1.5 text-xs font-semibold text-[#13294B] backdrop-blur hover:bg-white sm:px-3.5 sm:py-2"
              >
                Alerts
                {unreadCount > 0 && (
                  <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1E4D8B] px-1 text-[10px] font-bold text-[#EEF4FB]">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="glass-panel absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-xs rounded-2xl p-3 shadow-xl sm:w-80">
                  <div className="mb-2 flex items-center justify-between border-b border-[#13294B]/10 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#476285]">
                      Live Alerts
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-xs font-semibold text-[#1E4D8B] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#5B7494]">
                        No notifications yet
                      </p>
                    ) : (
                      notifications.slice(0, 12).map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl p-2.5 text-xs ${
                            n.isRead
                              ? "bg-white/50 text-[#476285]"
                              : "bg-[#7BB8F2]/35 font-medium text-[#13294B]"
                          }`}
                        >
                          <p>{n.message}</p>
                          <p className="mt-1 text-[10px] text-[#5B7494]">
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
              <span className="hidden rounded-full border border-[#13294B]/15 bg-white/60 px-3 py-1 text-xs font-semibold text-[#13294B] md:inline-block">
                {user.role}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="moss-pill rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-sm sm:px-4 sm:py-2"
              >
                Sign Out <span className="arrow-nudge">↗</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/register"
                className="hidden rounded-full border border-[#13294B]/20 bg-white/65 px-4 py-2 text-xs font-semibold text-[#13294B] transition hover:bg-white sm:inline-block"
              >
                Register
              </Link>
              <Link
                href="/login"
                className="moss-pill rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-sm sm:px-4 sm:py-2"
              >
                Sign In <span className="arrow-nudge">↗</span>
              </Link>
            </div>
          )}

        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav className="border-t border-[#13294B]/10 bg-[#EEF4FB]/95 px-4 pb-4 pt-3 backdrop-blur-md md:hidden">
          <a
            href="tel:+1122345678"
            className="mb-3 flex items-center justify-between rounded-2xl border border-[#1D4ED8] bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] px-4 py-2.5 text-white shadow-sm"
          >
            <span className="flex items-center gap-2 text-xs font-semibold">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#4ADE80] shadow-[0_0_8px_#4ADE80]" />
              24/7 Emergency Hotline
            </span>
            <span className="font-metrics text-sm font-bold tracking-wide">
              +1122345678
            </span>
          </a>

          <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-[#13294B]">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className={`rounded-2xl border px-3.5 py-2.5 ${
                pathname === "/"
                  ? "border-[#1E4D8B] bg-[#D6E6F7] text-[#1E4D8B]"
                  : "border-[#13294B]/10 bg-white/80"
              }`}
            >
              Home
            </Link>
            <Link
              href="/doctors"
              onClick={() => setMobileOpen(false)}
              className={`rounded-2xl border px-3.5 py-2.5 ${
                pathname === "/doctors"
                  ? "border-[#1E4D8B] bg-[#D6E6F7] text-[#1E4D8B]"
                  : "border-[#13294B]/10 bg-white/80"
              }`}
            >
              Doctors
            </Link>
            <Link
              href="/sessions"
              onClick={() => setMobileOpen(false)}
              className={`rounded-2xl border px-3.5 py-2.5 ${
                pathname.startsWith("/sessions")
                  ? "border-[#1E4D8B] bg-[#D6E6F7] text-[#1E4D8B]"
                  : "border-[#13294B]/10 bg-white/80"
              }`}
            >
              Sessions
            </Link>
            <Link
              href="/services"
              onClick={() => setMobileOpen(false)}
              className={`rounded-2xl border px-3.5 py-2.5 ${
                pathname === "/services"
                  ? "border-[#1E4D8B] bg-[#D6E6F7] text-[#1E4D8B]"
                  : "border-[#13294B]/10 bg-white/80"
              }`}
            >
              Our Services
            </Link>
            <Link
              href="/notices"
              onClick={() => setMobileOpen(false)}
              className={`rounded-2xl border px-3.5 py-2.5 ${
                pathname === "/notices"
                  ? "border-[#1E4D8B] bg-[#D6E6F7] text-[#1E4D8B]"
                  : "border-[#13294B]/10 bg-white/80"
              }`}
            >
              Notices
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileOpen(false)}
              className={`rounded-2xl border px-3.5 py-2.5 ${
                pathname === "/about"
                  ? "border-[#1E4D8B] bg-[#D6E6F7] text-[#1E4D8B]"
                  : "border-[#13294B]/10 bg-white/80"
              }`}
            >
              About Us
            </Link>
            {portalLink ? (
              <Link
                href={portalLink.href}
                onClick={() => setMobileOpen(false)}
                className="col-span-2 rounded-2xl bg-[#1E4D8B] px-3.5 py-2.5 text-center text-white"
              >
                {portalLink.label} ({user?.role})
              </Link>
            ) : (
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="col-span-2 rounded-2xl border border-[#13294B]/15 bg-white/90 px-3.5 py-2.5 text-center"
              >
                Patient Registration
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
