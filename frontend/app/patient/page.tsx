"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ChatRoom from "@/components/ChatRoom";
import Navbar from "@/components/Navbar";
import StatusBadge from "@/components/StatusBadge";
import { apiFetch, authFetch } from "@/lib/api";
import {
  Appointment,
  AuthUser,
  Consultation,
  PatientProfile,
} from "@/lib/types";
import { createStompClient, fetchWsToken, safeJsonParse } from "@/lib/ws";

export default function PatientPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [tab, setTab] = useState<"appointments" | "profile">("appointments");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Active modals/panels
  const [chatAppt, setChatAppt] = useState<Appointment | null>(null);
  const [summary, setSummary] = useState<Consultation | null>(null);
  const [feedbackAppt, setFeedbackAppt] = useState<Appointment | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  async function loadData() {
    setLoading(true);
    try {
      const [appts, prof] = await Promise.all([
        apiFetch<Appointment[]>("/patient/appointments"),
        apiFetch<PatientProfile>("/patient/profile"),
      ]);
      setAppointments(appts);
      setProfile(prof);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load patient portal");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    authFetch<AuthUser>("/api/auth/me").then((u) => {
      if (!u.authenticated) {
        router.push("/login");
        return;
      }
      if (u.role !== "CUSTOMER") {
        router.push("/dashboard");
        return;
      }
      setUser(u);
      loadData();
    });
  }, [router]);

  // Live queue updates for patient's active sessions (RT-01)
  const sessionIdsKey = Array.from(new Set(appointments.map((a) => a.sessionId))).join(",");
  useEffect(() => {
    if (!user?.authenticated || !sessionIdsKey) return;
    const sessionIds = sessionIdsKey.split(",").map(Number);
    let stompClient: ReturnType<typeof createStompClient> | null = null;

    fetchWsToken().then((token) => {
      if (!token) return;
      stompClient = createStompClient(token, (c) => {
        sessionIds.forEach((sid) => {
          c.subscribe(`/topic/sessions/${sid}/queue`, (msg) => {
            const q = safeJsonParse<{
              sessionId: number;
              currentServingNumber: number;
              status: string;
            }>(msg);
            if (!q) return;
            setAppointments((prev) =>
              prev.map((a) =>
                a.sessionId === q.sessionId
                  ? {
                      ...a,
                      currentServingNumber: q.currentServingNumber,
                      sessionStatus: q.status,
                      patientsAhead: Math.max(
                        0,
                        a.appointmentNumber - q.currentServingNumber - 1
                      ),
                    }
                  : a
              )
            );
          });
        });
      });
    });

    return () => {
      stompClient?.deactivate();
    };
  }, [user?.authenticated, sessionIdsKey]);

  async function handleCancel(appt: Appointment) {
    if (
      !confirm(
        `Cancel appointment ${appt.bookingReference} (#${appt.appointmentNumber})?`
      )
    ) {
      return;
    }
    setError("");
    setMessage("");
    try {
      await apiFetch(`/patient/appointments/${appt.id}/cancel`, {
        method: "PUT",
      });
      setMessage("Appointment cancelled.");
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Cancellation failed");
    }
  }

  async function openConsultationSummary(apptId: number) {
    setError("");
    try {
      const c = await apiFetch<Consultation>(`/patient/consultations/${apptId}`);
      setSummary(c);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to load summary");
    }
  }

  async function submitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!feedbackAppt) return;
    setError("");
    try {
      await apiFetch("/patient/feedback", {
        method: "POST",
        body: JSON.stringify({
          appointmentId: feedbackAppt.id,
          rating,
          comment: comment.trim(),
        }),
      });
      setMessage("Thank you! Your feedback has been submitted.");
      setFeedbackAppt(null);
      setComment("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit feedback");
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setError("");
    setMessage("");
    try {
      const updated = await apiFetch<PatientProfile>("/patient/profile", {
        method: "PUT",
        body: JSON.stringify({
          fullName: profile.fullName,
          dateOfBirth: profile.dateOfBirth,
          gender: profile.gender,
          phone: profile.phone,
          address: profile.address,
        }),
      });
      setProfile(updated);
      setMessage("Profile updated and encrypted successfully.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Profile update failed");
    }
  }

  return (
    <div className="min-h-screen bg-[#EEF0E4] text-[#28311F]">
      <Navbar user={user} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-editorial text-3xl font-semibold text-[#28311F]">
              Patient Portal
            </h1>
            <p className="text-xs text-[#535E49]">
              Track live queue numbers, join online consultations, and view
              prescriptions.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab("appointments")}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                tab === "appointments"
                  ? "bg-[#2C3A22] text-[#EEF0E4]"
                  : "border border-[#28311F]/20 bg-white/75 text-[#28311F]"
              }`}
            >
              My Appointments
            </button>
            <button
              type="button"
              onClick={() => setTab("profile")}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                tab === "profile"
                  ? "bg-[#2C3A22] text-[#EEF0E4]"
                  : "border border-[#28311F]/20 bg-white/75 text-[#28311F]"
              }`}
            >
              My Profile
            </button>
            <Link
              href="/"
              className="moss-pill rounded-full px-4 py-2 text-xs font-semibold"
            >
              + Book New <span className="arrow-nudge">↗</span>
            </Link>
          </div>
        </div>

        {message && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500">
            Loading your records...
          </div>
        ) : tab === "appointments" ? (
          <div className="space-y-4">
            {appointments.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <p className="font-semibold text-slate-700">
                  No appointments yet
                </p>
                <Link
                  href="/"
                  className="mt-3 inline-block text-sm font-semibold text-teal-700 hover:underline"
                >
                  Browse doctors and sessions →
                </Link>
              </div>
            ) : (
              appointments.map((a) => (
                <div
                  key={a.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {a.bookingReference}
                        </span>
                        <StatusBadge value={a.sessionType} />
                        <StatusBadge value={a.status} />
                        <StatusBadge value={a.paymentStatus} />
                      </div>
                      <h3 className="mt-1.5 text-lg font-bold text-slate-800">
                        {a.doctorName}{" "}
                        <span className="text-sm font-normal text-teal-700">
                          ({a.specialisationName})
                        </span>
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {a.sessionDate} • Est. {a.estimatedTime} •{" "}
                        {a.sessionType === "ONLINE"
                          ? "Online Room"
                          : `Room ${a.roomNumber}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 rounded-xl bg-slate-50 px-4 py-2.5 text-center">
                      <div>
                        <p className="text-[11px] text-slate-500">Your No.</p>
                        <p className="text-xl font-bold text-slate-900">
                          #{a.appointmentNumber}
                        </p>
                      </div>
                      <div className="h-8 w-px bg-slate-200" />
                      <div>
                        <p className="text-[11px] text-slate-500">Now Serving</p>
                        <p className="text-xl font-bold text-teal-700">
                          #{a.currentServingNumber}
                        </p>
                      </div>
                      {a.status === "BOOKED" || a.status === "ARRIVED" ? (
                        <>
                          <div className="h-8 w-px bg-slate-200" />
                          <div>
                            <p className="text-[11px] text-slate-500">Ahead</p>
                            <p className="text-xl font-bold text-blue-700">
                              {a.patientsAhead}
                            </p>
                          </div>
                        </>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    {a.sessionType === "ONLINE" &&
                      (a.status === "IN_CONSULTATION" ||
                        a.status === "COMPLETED") && (
                        <button
                          type="button"
                          onClick={() => setChatAppt(a)}
                          className="rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                        >
                          {a.status === "IN_CONSULTATION"
                            ? "Join Online Consultation"
                            : "View Consultation Chat"}
                        </button>
                      )}

                    {a.status === "COMPLETED" && (
                      <>
                        <button
                          type="button"
                          onClick={() => openConsultationSummary(a.id)}
                          className="rounded-xl bg-blue-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-900"
                        >
                          View &amp; Print Prescription
                        </button>
                        <button
                          type="button"
                          onClick={() => setFeedbackAppt(a)}
                          className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800"
                        >
                          Leave Feedback
                        </button>
                      </>
                    )}

                    {a.status === "BOOKED" && a.paymentStatus === "PENDING" && (
                      <button
                        type="button"
                        onClick={() => handleCancel(a)}
                        className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Cancel Appointment
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          profile && (
            <form
              onSubmit={saveProfile}
              className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Full Name
                </label>
                <input
                  value={profile.fullName}
                  onChange={(e) =>
                    setProfile({ ...profile, fullName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  NIC (Immutable)
                </label>
                <input
                  value={profile.nic}
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={profile.dateOfBirth}
                  onChange={(e) =>
                    setProfile({ ...profile, dateOfBirth: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Phone (07XXXXXXXX)
                </label>
                <input
                  value={profile.phone}
                  onChange={(e) =>
                    setProfile({ ...profile, phone: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Address
                </label>
                <input
                  value={profile.address || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, address: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="sm:col-span-2 rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
              >
                Save Profile
              </button>
            </form>
          )
        )}

        {/* Chat Modal */}
        {chatAppt && user?.userId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="w-full max-w-2xl rounded-2xl bg-white p-4 shadow-2xl">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-bold text-slate-900">
                  Consultation with {chatAppt.doctorName} ({chatAppt.bookingReference})
                </h3>
                <button
                  type="button"
                  onClick={() => setChatAppt(null)}
                  className="rounded-lg px-2.5 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100"
                >
                  Close
                </button>
              </div>
              <ChatRoom
                appointmentId={chatAppt.id}
                currentUserId={user.userId}
                readOnly={chatAppt.status !== "IN_CONSULTATION"}
              />
            </div>
          </div>
        )}

        {/* Summary & Prescription Modal */}
        {summary && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Consultation Summary &amp; Prescription
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ref: {summary.bookingReference} • {summary.doctorName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-xl bg-blue-800 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Print
                </button>
              </div>
              <div className="mt-4 space-y-3 text-sm">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Diagnosis
                  </p>
                  <p className="mt-0.5 text-slate-800">
                    {summary.diagnosis || "Not recorded"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Advice
                  </p>
                  <p className="mt-0.5 text-slate-800">
                    {summary.advice || "Not recorded"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Prescription
                  </p>
                  <p className="mt-0.5 whitespace-pre-line rounded-xl bg-slate-50 p-3 font-mono text-xs text-slate-800">
                    {summary.prescription || "No prescription issued"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSummary(null)}
                className="mt-5 w-full rounded-xl border border-slate-300 py-2 text-sm font-semibold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Feedback Modal */}
        {feedbackAppt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form
              onSubmit={submitFeedback}
              className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
            >
              <h3 className="text-lg font-bold text-slate-900">
                Rate {feedbackAppt.doctorName}
              </h3>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Rating (1–5)
                </label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Star{r > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Comment
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackAppt(null)}
                  className="flex-1 rounded-xl border border-slate-300 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-teal-600 py-2 text-sm font-semibold text-white"
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
