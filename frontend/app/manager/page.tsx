"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import StatusBadge from "@/components/StatusBadge";
import { apiFetch, authFetch, publicFetch } from "@/lib/api";
import {
  Appointment,
  AuthUser,
  Doctor,
  FeedbackItem,
  NoticeItem,
  PatientProfile,
  Room,
  Session,
  Specialisation,
} from "@/lib/types";

type Tab = "reception" | "sessions" | "catalog" | "notices" | "reports";

interface ManagerReports {
  totalAppointments: number;
  noShowCount: number;
  noShowRatePercent: number;
  totalPaidRevenue: number;
  todaysSessionsCount: number;
  appointmentsPerDay: { date: string; count: number }[];
  appointmentsByType: { sessionType: string; count: number }[];
  topDoctors: { doctorId: number; doctorName: string; appointments: number }[];
  averageRatingPerDoctor: {
    doctorId: number;
    doctorName: string;
    averageRating: number;
    reviewCount: number;
  }[];
}

export default function ManagerPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tab, setTab] = useState<Tab>("reception");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [todayAppts, setTodayAppts] = useState<Appointment[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [specs, setSpecs] = useState<Specialisation[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [reports, setReports] = useState<ManagerReports | null>(null);

  // Forms
  const [walkInNic, setWalkInNic] = useState("");
  const [walkInPatient, setWalkInPatient] = useState<PatientProfile | null>(null);
  const [walkInSessionId, setWalkInSessionId] = useState("");

  const [newSession, setNewSession] = useState({
    doctorId: "",
    roomId: "",
    sessionDate: "",
    startTime: "09:00",
    endTime: "12:00",
    sessionType: "PHYSICAL",
    capacity: 20,
    minutesPerPatient: 15,
    consultationFee: 2500,
  });

  const [newSpec, setNewSpec] = useState({ name: "", description: "" });
  const [newRoom, setNewRoom] = useState({
    roomNumber: "",
    roomName: "",
    locationDescription: "",
  });
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [newNotice, setNewNotice] = useState({ title: "", content: "" });

  async function loadAll() {
    try {
      const [appts, sess, docs, sps, rms, nts, fbs, rpts] = await Promise.all([
        apiFetch<Appointment[]>("/manager/reception/today"),
        publicFetch<Session[]>("/api/sessions"),
        publicFetch<Doctor[]>("/api/doctors"),
        publicFetch<Specialisation[]>("/api/specialisations"),
        apiFetch<Room[]>("/manager/rooms"),
        apiFetch<NoticeItem[]>("/manager/notices"),
        apiFetch<FeedbackItem[]>("/manager/feedback"),
        apiFetch<ManagerReports>("/manager/reports"),
      ]);
      setTodayAppts(appts);
      setSessions(sess);
      setDoctors(docs);
      setSpecs(sps);
      setRooms(rms);
      setNotices(nts);
      setFeedbacks(fbs);
      setReports(rpts);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load manager data");
    }
  }

  useEffect(() => {
    authFetch<AuthUser>("/api/auth/me").then((u) => {
      if (!u.authenticated) {
        router.push("/login");
        return;
      }
      if (u.role !== "MANAGER") {
        router.push("/dashboard");
        return;
      }
      setUser(u);
      loadAll();
    });
  }, [router]);

  async function lookupPatientByNic() {
    setError("");
    try {
      const p = await apiFetch<PatientProfile>(
        `/manager/patients/by-nic?nic=${encodeURIComponent(walkInNic.trim())}`
      );
      setWalkInPatient(p);
    } catch (err: unknown) {
      setWalkInPatient(null);
      setError(err instanceof Error ? err.message : "Patient not found");
    }
  }

  async function createWalkInBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!walkInPatient || !walkInSessionId) return;
    setError("");
    setMessage("");
    try {
      const appt = await apiFetch<Appointment>("/manager/reception/walk-in", {
        method: "POST",
        body: JSON.stringify({
          patientId: walkInPatient.id,
          sessionId: Number(walkInSessionId),
        }),
      });
      setMessage(
        `Walk-in booked: ${appt.bookingReference} (#${appt.appointmentNumber})`
      );
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Walk-in booking failed");
    }
  }

  async function markArrived(id: number) {
    setError("");
    try {
      await apiFetch(`/manager/appointments/${id}/arrive`, { method: "PUT" });
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to mark arrived");
    }
  }

  async function markPaid(id: number, method: "CASH" | "CARD") {
    setError("");
    try {
      await apiFetch(`/manager/appointments/${id}/payment`, {
        method: "PUT",
        body: JSON.stringify({ paymentStatus: "PAID", paymentMethod: method }),
      });
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Payment update failed");
    }
  }

  async function createSession(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await apiFetch("/manager/sessions", {
        method: "POST",
        body: JSON.stringify({
          doctorId: Number(newSession.doctorId),
          roomId:
            newSession.sessionType === "PHYSICAL"
              ? Number(newSession.roomId)
              : null,
          sessionDate: newSession.sessionDate,
          startTime: newSession.startTime,
          endTime: newSession.endTime,
          sessionType: newSession.sessionType,
          capacity: Number(newSession.capacity),
          minutesPerPatient: Number(newSession.minutesPerPatient),
          consultationFee: Number(newSession.consultationFee),
        }),
      });
      setMessage("Session created successfully.");
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create session");
    }
  }

  async function delaySession(id: number) {
    const mins = prompt("Enter delay in minutes:", "15");
    if (mins === null) return;
    setError("");
    try {
      await apiFetch(`/manager/sessions/${id}/delay`, {
        method: "PUT",
        body: JSON.stringify({ delayMinutes: Number(mins) }),
      });
      setMessage(`Session #${id} delayed by ${mins} minutes; patients notified.`);
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delay session");
    }
  }

  async function cancelSession(id: number) {
    if (!confirm("Cancel this session and notify all booked patients?")) return;
    setError("");
    try {
      await apiFetch(`/manager/sessions/${id}/cancel`, { method: "PUT" });
      setMessage(`Session #${id} cancelled; patients notified live.`);
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to cancel session");
    }
  }

  return (
    <div className="min-h-screen bg-[#EEF4FB] text-[#13294B]">
      <Navbar user={user} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-editorial text-3xl font-semibold text-[#13294B]">
              Manager Portal
            </h1>
            <p className="text-xs text-[#476285]">
              Reception desk, sessions, hospital resources, notices, and reports.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["reception", "Reception"],
                ["sessions", "Sessions"],
                ["catalog", "Doctors & Rooms"],
                ["notices", "Notices & Feedback"],
                ["reports", "Reports"],
              ] as [Tab, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  tab === k
                    ? "bg-[#1E4D8B] text-[#EEF4FB]"
                    : "border border-[#13294B]/20 bg-white/75 text-[#13294B]"
                }`}
              >
                {label}
              </button>
            ))}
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

        {tab === "reception" && (
          <div className="space-y-6">
            {/* Walk-in booking */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">
                Walk-in Patient Booking
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  value={walkInNic}
                  onChange={(e) => setWalkInNic(e.target.value)}
                  placeholder="Enter Patient NIC..."
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={lookupPatientByNic}
                  className="rounded-xl bg-blue-800 px-4 py-2 text-xs font-semibold text-white"
                >
                  Find Patient
                </button>
              </div>
              {walkInPatient && (
                <form
                  onSubmit={createWalkInBooking}
                  className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3"
                >
                  <span className="text-sm font-semibold text-slate-800">
                    {walkInPatient.fullName} ({walkInPatient.phone})
                  </span>
                  <select
                    required
                    value={walkInSessionId}
                    onChange={(e) => setWalkInSessionId(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="">Select Session...</option>
                    {sessions
                      .filter(
                        (s) =>
                          s.status !== "CANCELLED" && s.status !== "COMPLETED"
                      )
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.doctorName} • {s.sessionDate} {s.startTime} (
                          {s.sessionType})
                        </option>
                      ))}
                  </select>
                  <button
                    type="submit"
                    className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Book Walk-in
                  </button>
                </form>
              )}
            </div>

            {/* Today's Reception Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-5">
                <h2 className="text-base font-bold text-slate-900">
                  Today&apos;s Appointments ({todayAppts.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Ref / No.</th>
                      <th className="px-4 py-3">Patient</th>
                      <th className="px-4 py-3">Doctor</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3">Reception Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {todayAppts.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-8 text-center text-xs text-slate-400"
                        >
                          No appointments scheduled for today.
                        </td>
                      </tr>
                    ) : (
                      todayAppts.map((a) => (
                        <tr key={a.id}>
                          <td className="px-4 py-3 text-xs font-semibold">
                            {a.bookingReference} (#{a.appointmentNumber})
                          </td>
                          <td className="px-4 py-3">{a.patientName}</td>
                          <td className="px-4 py-3 text-xs">
                            {a.doctorName} ({a.sessionType})
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge value={a.status} />
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge value={a.paymentStatus} />{" "}
                            <span className="text-xs text-slate-500">
                              {a.paymentMethod || ""}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5">
                              {a.sessionType === "PHYSICAL" &&
                                a.status === "BOOKED" && (
                                  <button
                                    type="button"
                                    onClick={() => markArrived(a.id)}
                                    className="rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white"
                                  >
                                    Mark Arrived
                                  </button>
                                )}
                              {a.paymentStatus !== "PAID" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => markPaid(a.id, "CASH")}
                                    className="rounded-lg bg-blue-800 px-2.5 py-1 text-xs font-semibold text-white"
                                  >
                                    Paid (Cash)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => markPaid(a.id, "CARD")}
                                    className="rounded-lg border border-blue-700 px-2.5 py-1 text-xs font-semibold text-blue-800"
                                  >
                                    Paid (Card)
                                  </button>
                                </>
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
          </div>
        )}

        {tab === "sessions" && (
          <div className="space-y-6">
            <form
              onSubmit={createSession}
              className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-3"
            >
              <h2 className="sm:col-span-3 text-base font-bold text-slate-900">
                Create New Session
              </h2>
              <select
                required
                value={newSession.doctorId}
                onChange={(e) =>
                  setNewSession({ ...newSession, doctorId: e.target.value })
                }
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Select Doctor...</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.displayName} ({d.specialisationName})
                  </option>
                ))}
              </select>

              <select
                value={newSession.sessionType}
                onChange={(e) =>
                  setNewSession({ ...newSession, sessionType: e.target.value })
                }
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="PHYSICAL">PHYSICAL</option>
                <option value="ONLINE">ONLINE</option>
              </select>

              <select
                required={newSession.sessionType === "PHYSICAL"}
                disabled={newSession.sessionType === "ONLINE"}
                value={newSession.roomId}
                onChange={(e) =>
                  setNewSession({ ...newSession, roomId: e.target.value })
                }
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
              >
                <option value="">Select Room...</option>
                {rooms
                  .filter((r) => r.isActive)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.roomNumber} - {r.roomName}
                    </option>
                  ))}
              </select>

              <input
                type="date"
                required
                value={newSession.sessionDate}
                onChange={(e) =>
                  setNewSession({ ...newSession, sessionDate: e.target.value })
                }
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="time"
                required
                value={newSession.startTime}
                onChange={(e) =>
                  setNewSession({ ...newSession, startTime: e.target.value })
                }
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="time"
                required
                value={newSession.endTime}
                onChange={(e) =>
                  setNewSession({ ...newSession, endTime: e.target.value })
                }
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={1}
                max={60}
                value={newSession.capacity}
                onChange={(e) =>
                  setNewSession({
                    ...newSession,
                    capacity: Number(e.target.value),
                  })
                }
                placeholder="Max Patients (1-60)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={5}
                max={30}
                value={newSession.minutesPerPatient}
                onChange={(e) =>
                  setNewSession({
                    ...newSession,
                    minutesPerPatient: Number(e.target.value),
                  })
                }
                placeholder="Mins/Patient (5-30)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={0}
                value={newSession.consultationFee}
                onChange={(e) =>
                  setNewSession({
                    ...newSession,
                    consultationFee: Number(e.target.value),
                  })
                }
                placeholder="Fee (LKR)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />

              <button
                type="submit"
                className="sm:col-span-3 rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white"
              >
                Create Session
              </button>
            </form>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Doctor</th>
                      <th className="px-4 py-3">Date &amp; Time</th>
                      <th className="px-4 py-3">Type / Room</th>
                      <th className="px-4 py-3">Booked</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sessions.map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-3 font-semibold">
                          {s.doctorName}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {s.sessionDate} {s.startTime}–{s.endTime}
                          {s.delayMinutes > 0 && (
                            <span className="ml-1 text-amber-600">
                              (+{s.delayMinutes}m delay)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <StatusBadge value={s.sessionType} />{" "}
                          {s.roomNumber || ""}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {s.bookedCount}/{s.capacity}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge value={s.status} />
                        </td>
                        <td className="px-4 py-3">
                          {s.status !== "CANCELLED" &&
                            s.status !== "COMPLETED" && (
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => delaySession(s.id)}
                                  className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"
                                >
                                  Delay
                                </button>
                                <button
                                  type="button"
                                  onClick={() => cancelSession(s.id)}
                                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"
                                >
                                  Cancel
                                </button>
                              </div>
                            )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === "catalog" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
              <h2 className="text-base font-bold text-slate-900">
                Doctor Profiles ({doctors.length})
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {doctors.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {d.displayName}
                        </p>
                        <p className="font-medium text-teal-700">
                          {d.specialisationName} • {d.slmcNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingDoctor(d)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="mt-2 text-slate-600">{d.qualifications}</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      Fee: LKR {Number(d.consultationFee).toLocaleString()}
                    </p>
                    {d.bio && (
                      <p className="mt-1 text-slate-500">{d.bio}</p>
                    )}
                  </div>
                ))}
              </div>

              {editingDoctor && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setError("");
                    setMessage("");
                    try {
                      await apiFetch(`/manager/doctors/${editingDoctor.id}`, {
                        method: "PUT",
                        body: JSON.stringify({
                          userId: editingDoctor.userId,
                          specialisationId: editingDoctor.specialisationId,
                          slmcNumber: editingDoctor.slmcNumber,
                          qualifications: editingDoctor.qualifications,
                          displayName: editingDoctor.displayName,
                          consultationFee: Number(editingDoctor.consultationFee),
                          bio: editingDoctor.bio,
                        }),
                      });
                      setEditingDoctor(null);
                      setMessage("Doctor profile updated.");
                      loadAll();
                    } catch (err: unknown) {
                      setError(
                        err instanceof Error ? err.message : "Failed to update doctor"
                      );
                    }
                  }}
                  className="mt-4 grid gap-3 rounded-xl border border-teal-200 bg-teal-50/50 p-4 sm:grid-cols-3"
                >
                  <h3 className="sm:col-span-3 text-sm font-bold text-slate-900">
                    Edit Doctor Profile: {editingDoctor.displayName}
                  </h3>
                  <input
                    required
                    value={editingDoctor.displayName}
                    onChange={(e) =>
                      setEditingDoctor({ ...editingDoctor, displayName: e.target.value })
                    }
                    placeholder="Display Name"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <select
                    value={editingDoctor.specialisationId}
                    onChange={(e) =>
                      setEditingDoctor({
                        ...editingDoctor,
                        specialisationId: Number(e.target.value),
                      })
                    }
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    {specs.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.name}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={editingDoctor.slmcNumber}
                    onChange={(e) =>
                      setEditingDoctor({ ...editingDoctor, slmcNumber: e.target.value })
                    }
                    placeholder="SLMC Number"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    required
                    value={editingDoctor.qualifications}
                    onChange={(e) =>
                      setEditingDoctor({ ...editingDoctor, qualifications: e.target.value })
                    }
                    placeholder="Qualifications"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingDoctor.consultationFee}
                    onChange={(e) =>
                      setEditingDoctor({
                        ...editingDoctor,
                        consultationFee: Number(e.target.value),
                      })
                    }
                    placeholder="Fee (LKR)"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    value={editingDoctor.bio || ""}
                    onChange={(e) =>
                      setEditingDoctor({ ...editingDoctor, bio: e.target.value })
                    }
                    placeholder="Bio"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <div className="flex gap-2 sm:col-span-3">
                    <button
                      type="submit"
                      className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Save Doctor
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingDoctor(null)}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">
                Specialisations ({specs.length})
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch("/manager/specialisations", {
                    method: "POST",
                    body: JSON.stringify(newSpec),
                  });
                  setNewSpec({ name: "", description: "" });
                  loadAll();
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  required
                  placeholder="Name"
                  value={newSpec.name}
                  onChange={(e) =>
                    setNewSpec({ ...newSpec, name: e.target.value })
                  }
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white"
                >
                  Add
                </button>
              </form>
              <ul className="mt-4 space-y-2 text-sm">
                {specs.map((sp) => (
                  <li
                    key={sp.id}
                    className="rounded-xl bg-slate-50 px-3 py-2 font-medium"
                  >
                    {sp.name}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">
                Consultation Rooms ({rooms.length})
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch("/manager/rooms", {
                    method: "POST",
                    body: JSON.stringify(newRoom),
                  });
                  setNewRoom({
                    roomNumber: "",
                    roomName: "",
                    locationDescription: "",
                  });
                  loadAll();
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  required
                  placeholder="Room No. (e.g. R203)"
                  value={newRoom.roomNumber}
                  onChange={(e) =>
                    setNewRoom({ ...newRoom, roomNumber: e.target.value })
                  }
                  className="w-32 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  placeholder="Room Name"
                  value={newRoom.roomName}
                  onChange={(e) =>
                    setNewRoom({ ...newRoom, roomName: e.target.value })
                  }
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white"
                >
                  Add
                </button>
              </form>
              <ul className="mt-4 space-y-2 text-sm">
                {rooms.map((r) => (
                  <li
                    key={r.id}
                    className="flex justify-between rounded-xl bg-slate-50 px-3 py-2"
                  >
                    <span className="font-medium">
                      {r.roomNumber} — {r.roomName}
                    </span>
                    <StatusBadge value={r.isActive ? "ACTIVE" : "INACTIVE"} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "notices" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">
                Publish Hospital Notice
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch("/manager/notices", {
                    method: "POST",
                    body: JSON.stringify(newNotice),
                  });
                  setNewNotice({ title: "", content: "" });
                  loadAll();
                }}
                className="mt-3 space-y-3"
              >
                <input
                  required
                  placeholder="Notice Title"
                  value={newNotice.title}
                  onChange={(e) =>
                    setNewNotice({ ...newNotice, title: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Notice Content"
                  value={newNotice.content}
                  onChange={(e) =>
                    setNewNotice({ ...newNotice, content: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Publish Notice
                </button>
              </form>

              <div className="mt-4 space-y-2">
                {notices.map((n) => (
                  <div
                    key={n.id}
                    className="flex items-start justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-800">{n.title}</p>
                      <p className="text-slate-600">{n.content}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/manager/notices/${n.id}`, {
                          method: "DELETE",
                        });
                        loadAll();
                      }}
                      className="text-rose-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">
                Feedback Moderation ({feedbacks.length})
              </h2>
              <div className="mt-4 space-y-3">
                {feedbacks.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-600">
                        {"★".repeat(f.rating)}
                      </span>
                      <StatusBadge value={f.status} />
                    </div>
                    <p className="mt-1 text-slate-700">{f.comment}</p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(
                            `/manager/feedback/${f.id}/status?status=APPROVED`,
                            { method: "PUT" }
                          );
                          loadAll();
                        }}
                        className="rounded-lg bg-emerald-600 px-2 py-1 text-white"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(
                            `/manager/feedback/${f.id}/status?status=HIDDEN`,
                            { method: "PUT" }
                          );
                          loadAll();
                        }}
                        className="rounded-lg bg-slate-600 px-2 py-1 text-white"
                      >
                        Hide
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/manager/feedback/${f.id}`, {
                            method: "DELETE",
                          });
                          loadAll();
                        }}
                        className="rounded-lg bg-rose-600 px-2 py-1 text-white"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "reports" && reports && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Total Appointments</p>
                <p className="mt-1 text-2xl font-bold">
                  {reports.totalAppointments}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Paid Revenue</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  LKR {Number(reports.totalPaidRevenue).toLocaleString()}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">No-Show Rate</p>
                <p className="mt-1 text-2xl font-bold text-rose-700">
                  {reports.noShowRatePercent}%
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Today&apos;s Sessions</p>
                <p className="mt-1 text-2xl font-bold text-teal-700">
                  {reports.todaysSessionsCount}
                </p>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-slate-900">
                  Top Doctors by Appointments
                </h3>
                <ul className="mt-3 space-y-2 text-sm">
                  {reports.topDoctors.map((d) => (
                    <li
                      key={d.doctorId}
                      className="flex justify-between rounded-xl bg-slate-50 px-3 py-2"
                    >
                      <span>{d.doctorName}</span>
                      <span className="font-bold">{d.appointments}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-slate-900">
                  Average Rating per Doctor
                </h3>
                <ul className="mt-3 space-y-2 text-sm">
                  {reports.averageRatingPerDoctor.map((r) => (
                    <li
                      key={r.doctorId}
                      className="flex justify-between rounded-xl bg-slate-50 px-3 py-2"
                    >
                      <span>{r.doctorName}</span>
                      <span className="font-bold text-amber-600">
                        {r.averageRating} ★ ({r.reviewCount})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
