"use client";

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
  Session,
} from "@/lib/types";

export default function DoctorPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [activeConsultAppt, setActiveConsultAppt] =
    useState<Appointment | null>(null);
  const [consultForm, setConsultForm] = useState({
    diagnosis: "",
    advice: "",
    prescription: "",
    consultationNotes: "",
    finalized: false,
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadSessions() {
    try {
      const list = await apiFetch<Session[]>("/doctor/sessions");
      setSessions(list);
      if (selectedSession) {
        const updated = list.find((s) => s.id === selectedSession.id);
        if (updated) setSelectedSession(updated);
      } else if (list.length > 0) {
        selectSession(list[0]);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load sessions");
    }
  }

  async function selectSession(s: Session) {
    setSelectedSession(s);
    try {
      const appts = await apiFetch<Appointment[]>(
        `/doctor/sessions/${s.id}/appointments`
      );
      setAppointments(appts);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load patient list"
      );
    }
  }

  useEffect(() => {
    authFetch<AuthUser>("/api/auth/me").then((u) => {
      if (!u.authenticated) {
        router.push("/login");
        return;
      }
      if (u.role !== "DOCTOR") {
        router.push("/dashboard");
        return;
      }
      setUser(u);
      loadSessions();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function sessionAction(action: "start" | "end" | "call-next") {
    if (!selectedSession) return;
    setError("");
    setMessage("");
    try {
      const updated = await apiFetch<Session>(
        `/doctor/sessions/${selectedSession.id}/${action}`,
        { method: "POST" }
      );
      setSelectedSession(updated);
      await loadSessions();
      await selectSession(updated);
      setMessage(`Session updated (${action.replace("-", " ")}).`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Action failed");
    }
  }

  async function updateApptStatus(apptId: number, status: string) {
    setError("");
    try {
      await apiFetch(`/doctor/appointments/${apptId}/status?status=${status}`, {
        method: "PUT",
      });
      if (selectedSession) await selectSession(selectedSession);
      await loadSessions();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Status update failed");
    }
  }

  async function openConsultation(appt: Appointment) {
    setError("");
    setActiveConsultAppt(appt);
    try {
      const c = await apiFetch<Consultation>(`/doctor/consultations/${appt.id}`);
      setConsultForm({
        diagnosis: c.diagnosis || "",
        advice: c.advice || "",
        prescription: c.prescription || "",
        consultationNotes: c.consultationNotes || "",
        finalized: c.finalized,
      });
    } catch {
      setConsultForm({
        diagnosis: "",
        advice: "",
        prescription: "",
        consultationNotes: "",
        finalized: false,
      });
    }
  }

  async function saveConsultation(finalize: boolean) {
    if (!activeConsultAppt) return;
    setError("");
    setMessage("");
    try {
      const saved = await apiFetch<Consultation>(
        `/doctor/consultations/${activeConsultAppt.id}`,
        {
          method: "PUT",
          body: JSON.stringify({
            diagnosis: consultForm.diagnosis,
            advice: consultForm.advice,
            prescription: consultForm.prescription,
            consultationNotes: consultForm.consultationNotes,
            finalizeConsultation: finalize,
          }),
        }
      );
      setConsultForm((f) => ({ ...f, finalized: saved.finalized }));
      setMessage(
        finalize
          ? "Consultation finalized and appointment marked COMPLETED."
          : "Consultation notes saved (encrypted)."
      );
      if (selectedSession) await selectSession(selectedSession);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save consultation"
      );
    }
  }

  return (
    <div className="min-h-screen bg-[#EEF0E4] text-[#28311F]">
      <Navbar user={user} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-[#28311F]">
            Doctor Portal
          </h1>
          <p className="text-xs text-[#535E49]">
            Manage your channelling queue, call patients live, and conduct
            encrypted online consultations.
          </p>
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

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Sessions Sidebar */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              My Sessions ({sessions.length})
            </h2>
            {sessions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => selectSession(s)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  selectedSession?.id === s.id
                    ? "border-teal-600 bg-teal-50/60 shadow-sm"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {s.sessionDate}
                  </span>
                  <StatusBadge value={s.sessionType} />
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {s.startTime} – {s.endTime} •{" "}
                  {s.sessionType === "ONLINE" ? "Online" : `Room ${s.roomNumber}`}
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <StatusBadge value={s.status} />
                  <span className="text-xs font-semibold text-teal-700">
                    Serving #{s.currentServingNumber} • {s.bookedCount}/
                    {s.capacity}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Patient Queue */}
          <div className="space-y-4 lg:col-span-2">
            {selectedSession ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Session #{selectedSession.id} • Now Serving #
                      {selectedSession.currentServingNumber}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {selectedSession.sessionDate} ({selectedSession.startTime} –{" "}
                      {selectedSession.endTime})
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedSession.status !== "IN_PROGRESS" &&
                      selectedSession.status !== "COMPLETED" &&
                      selectedSession.status !== "CANCELLED" && (
                        <button
                          type="button"
                          onClick={() => sessionAction("start")}
                          className="rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white"
                        >
                          Start Session
                        </button>
                      )}
                    {selectedSession.status !== "COMPLETED" &&
                      selectedSession.status !== "CANCELLED" && (
                        <>
                          <button
                            type="button"
                            onClick={() => sessionAction("call-next")}
                            className="rounded-xl bg-blue-800 px-3.5 py-2 text-xs font-semibold text-white"
                          >
                            Call Next Patient
                          </button>
                          <button
                            type="button"
                            onClick={() => sessionAction("end")}
                            className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
                          >
                            End Session
                          </button>
                        </>
                      )}
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">No.</th>
                          <th className="px-4 py-3">Patient</th>
                          <th className="px-4 py-3">Reason</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {appointments.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="px-4 py-8 text-center text-xs text-slate-400"
                            >
                              No appointments in this session.
                            </td>
                          </tr>
                        ) : (
                          appointments.map((a) => (
                            <tr key={a.id}>
                              <td className="px-4 py-3 font-bold">
                                #{a.appointmentNumber}
                              </td>
                              <td className="px-4 py-3 font-medium text-slate-800">
                                {a.patientName}
                                <p className="text-[11px] text-slate-400">
                                  {a.bookingReference}
                                </p>
                              </td>
                              <td className="px-4 py-3 text-xs text-slate-600">
                                {a.reasonForVisit || "—"}
                              </td>
                              <td className="px-4 py-3">
                                <StatusBadge value={a.status} />
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap gap-1.5">
                                  {(a.status === "BOOKED" ||
                                    a.status === "ARRIVED") && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateApptStatus(a.id, "IN_CONSULTATION")
                                      }
                                      className="rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white"
                                    >
                                      Start
                                    </button>
                                  )}
                                  {a.status !== "CANCELLED" &&
                                    a.status !== "COMPLETED" && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => openConsultation(a)}
                                          className="rounded-lg bg-blue-800 px-2.5 py-1 text-xs font-semibold text-white"
                                        >
                                          Consult / Rx
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateApptStatus(a.id, "NO_SHOW")
                                          }
                                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"
                                        >
                                          No Show
                                        </button>
                                      </>
                                    )}
                                  {a.status === "COMPLETED" && (
                                    <button
                                      type="button"
                                      onClick={() => openConsultation(a)}
                                      className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700"
                                    >
                                      View Record
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500">
                Select a session to view patients.
              </div>
            )}
          </div>
        </div>

        {/* Consultation Room Modal */}
        {activeConsultAppt && user?.userId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
            <div className="my-8 w-full max-w-5xl rounded-2xl bg-white p-6 shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Consultation: {activeConsultAppt.patientName} (#
                    {activeConsultAppt.appointmentNumber})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Reason: {activeConsultAppt.reasonForVisit || "Not specified"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveConsultAppt(null)}
                  className="rounded-lg px-3 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100"
                >
                  Close
                </button>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {activeConsultAppt.sessionType === "ONLINE" && (
                  <ChatRoom
                    appointmentId={activeConsultAppt.id}
                    currentUserId={user.userId}
                    readOnly={
                      consultForm.finalized ||
                      activeConsultAppt.status !== "IN_CONSULTATION"
                    }
                  />
                )}

                <div
                  className={`space-y-3 ${
                    activeConsultAppt.sessionType !== "ONLINE"
                      ? "lg:col-span-2"
                      : ""
                  }`}
                >
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Diagnosis
                    </label>
                    <input
                      disabled={consultForm.finalized}
                      value={consultForm.diagnosis}
                      onChange={(e) =>
                        setConsultForm({
                          ...consultForm,
                          diagnosis: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Advice
                    </label>
                    <textarea
                      rows={2}
                      disabled={consultForm.finalized}
                      value={consultForm.advice}
                      onChange={(e) =>
                        setConsultForm({
                          ...consultForm,
                          advice: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Prescription
                    </label>
                    <textarea
                      rows={3}
                      disabled={consultForm.finalized}
                      value={consultForm.prescription}
                      onChange={(e) =>
                        setConsultForm({
                          ...consultForm,
                          prescription: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Private Doctor Notes
                    </label>
                    <textarea
                      rows={2}
                      disabled={consultForm.finalized}
                      value={consultForm.consultationNotes}
                      onChange={(e) =>
                        setConsultForm({
                          ...consultForm,
                          consultationNotes: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                    />
                  </div>

                  {!consultForm.finalized && (
                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => saveConsultation(false)}
                        className="flex-1 rounded-xl border border-teal-600 py-2.5 text-xs font-semibold text-teal-700"
                      >
                        Save Draft
                      </button>
                      <button
                        type="button"
                        onClick={() => saveConsultation(true)}
                        className="flex-1 rounded-xl bg-teal-600 py-2.5 text-xs font-semibold text-white"
                      >
                        End Consultation &amp; Finalize
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
