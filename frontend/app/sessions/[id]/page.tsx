"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import StatusBadge from "@/components/StatusBadge";
import { apiFetch, authFetch, publicFetch } from "@/lib/api";
import { Appointment, AuthUser, Session } from "@/lib/types";
import { createStompClient, safeJsonParse } from "@/lib/ws";

function SessionDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const sessionId = Number(params.id);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [bookedAppt, setBookedAppt] = useState<Appointment | null>(null);

  useEffect(() => {
    authFetch<AuthUser>("/api/auth/me").then(setUser).catch(() => {});
    publicFetch<Session>(`/api/sessions/${sessionId}`)
      .then(setSession)
      .catch((err) => setError(err.message || "Session not found"))
      .finally(() => setLoading(false));
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) return;
    const client = createStompClient(null, (c) => {
      c.subscribe(`/topic/sessions/${sessionId}/availability`, (msg) => {
        const update = safeJsonParse<{
          bookedCount: number;
          numbersLeft: number;
          status: string;
        }>(msg);
        if (!update) return;
        setSession((prev) =>
          prev
            ? {
                ...prev,
                bookedCount: update.bookedCount,
                numbersLeft: update.numbersLeft,
                status: update.status as Session["status"],
              }
            : prev
        );
      });

      c.subscribe(`/topic/sessions/${sessionId}/queue`, (msg) => {
        const q = safeJsonParse<{
          currentServingNumber: number;
          status: string;
          delayMinutes: number;
        }>(msg);
        if (!q) return;
        setSession((prev) =>
          prev
            ? {
                ...prev,
                currentServingNumber: q.currentServingNumber,
                status: q.status as Session["status"],
                delayMinutes: q.delayMinutes,
              }
            : prev
        );
      });
    });

    return () => {
      client.deactivate();
    };
  }, [sessionId]);

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const appt = await apiFetch<Appointment>("/patient/appointments", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          reasonForVisit: reason.trim(),
        }),
      });
      setBookedAppt(appt);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Booking failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#EEF0E4] text-[#28311F]">
      <Navbar user={user} />

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="text-xs font-semibold text-[#2C3A22] hover:underline"
        >
          ← Back to all sessions
        </Link>

        {loading ? (
          <div className="glass-panel mt-6 rounded-3xl p-10 text-center text-sm text-[#535E49]">
            Loading session details...
          </div>
        ) : !session ? (
          <div className="mt-6 rounded-3xl border border-rose-300 bg-rose-50 p-6 text-sm text-rose-800">
            {error || "Session not found"}
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="glass-panel rounded-[24px] p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-editorial text-2xl font-semibold text-[#28311F]">
                    {session.doctorName}
                  </h1>
                  <p className="text-sm font-medium text-[#535E49]">
                    {session.specialisationName}
                  </p>
                </div>
                <div className="flex gap-2">
                  <StatusBadge value={session.sessionType} />
                  <StatusBadge value={session.status} />
                </div>
              </div>

              <div className="mt-6 grid gap-4 rounded-2xl bg-white/60 p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#535E49]">Date &amp; Time</p>
                  <p className="font-semibold text-[#28311F]">
                    {session.sessionDate} • {session.startTime} – {session.endTime}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#535E49]">Room / Channel</p>
                  <p className="font-semibold text-[#28311F]">
                    {session.sessionType === "ONLINE"
                      ? "Online Consultation Room"
                      : `${session.roomNumber} (${session.roomName || "Clinic"})`}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#535E49]">Consultation Fee</p>
                  <p className="font-metrics font-semibold text-[#28311F]">
                    LKR {Number(session.consultationFee).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#535E49]">Live Availability</p>
                  <p className="font-metrics font-bold text-[#2C3A22]">
                    {session.numbersLeft} numbers left (Now serving #
                    {session.currentServingNumber})
                  </p>
                </div>
              </div>

              {session.delayMinutes > 0 && (
                <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-900">
                  Note: This session has a delay of {session.delayMinutes} minutes.
                </div>
              )}
            </div>

            {bookedAppt ? (
              <div className="rounded-[24px] border border-[#78A65A]/40 bg-[#A9D18E]/30 p-6">
                <h2 className="font-editorial text-lg font-semibold text-[#1E2917]">
                  Appointment Confirmed!
                </h2>
                <div className="mt-4 grid gap-3 text-sm text-[#1E2917] sm:grid-cols-2">
                  <p>
                    <strong>Booking Reference:</strong>{" "}
                    {bookedAppt.bookingReference}
                  </p>
                  <p>
                    <strong>Appointment Number:</strong> #
                    {bookedAppt.appointmentNumber}
                  </p>
                  <p>
                    <strong>Estimated Time:</strong> {bookedAppt.estimatedTime}
                  </p>
                  <p>
                    <strong>Room / Type:</strong>{" "}
                    {bookedAppt.sessionType === "ONLINE"
                      ? "Online Consultation"
                      : bookedAppt.roomNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => router.push("/patient")}
                  className="moss-pill mt-5 rounded-full px-5 py-2.5 text-sm font-semibold"
                >
                  Go to My Appointments <span className="arrow-nudge">↗</span>
                </button>
              </div>
            ) : user?.authenticated && user.role === "CUSTOMER" ? (
              <form
                onSubmit={handleBook}
                className="glass-panel rounded-[24px] p-6 shadow-sm"
              >
                <h2 className="font-editorial text-lg font-semibold text-[#28311F]">
                  Book This Session
                </h2>
                <p className="mt-1 text-xs text-[#535E49]">
                  Your reason for visit is encrypted at rest with AES-256-GCM and
                  visible only to you and the treating doctor.
                </p>

                <div className="mt-4">
                  <label
                    htmlFor="reason"
                    className="mb-1.5 block text-sm font-semibold text-[#28311F]"
                  >
                    Reason for Visit
                  </label>
                  <textarea
                    id="reason"
                    rows={3}
                    maxLength={500}
                    required
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Briefly describe your symptoms or reason for consultation..."
                    className="w-full rounded-2xl border border-[#28311F]/20 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2C3A22]"
                  />
                </div>

                {error && (
                  <p className="mt-3 rounded-2xl bg-rose-100 p-3 text-xs font-medium text-rose-800">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={
                    submitting ||
                    session.numbersLeft === 0 ||
                    session.status === "CANCELLED" ||
                    session.status === "COMPLETED"
                  }
                  className="moss-pill mt-4 w-full rounded-full py-3 text-sm font-semibold disabled:opacity-50"
                >
                  {submitting ? "Booking..." : "Confirm Appointment ↗"}
                </button>
              </form>
            ) : (
              <div className="glass-panel rounded-[24px] p-6 text-center">
                <p className="text-sm text-[#535E49]">
                  {user?.authenticated
                    ? `Signed in as ${user.role}. Only PATIENT (CUSTOMER) accounts can book online.`
                    : "Please sign in or register as a patient to book this session."}
                </p>
                {!user?.authenticated && (
                  <div className="mt-4 flex justify-center gap-3">
                    <Link
                      href="/login"
                      className="moss-pill rounded-full px-5 py-2 text-sm font-semibold"
                    >
                      Sign In <span className="arrow-nudge">↗</span>
                    </Link>
                    <Link
                      href="/register"
                      className="rounded-full border border-[#28311F]/20 bg-white px-5 py-2 text-sm font-semibold text-[#28311F]"
                    >
                      Register
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default function SessionDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#EEF0E4] p-10 text-center text-sm text-[#535E49]">
          Loading session...
        </div>
      }
    >
      <SessionDetailContent />
    </Suspense>
  );
}
