"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import StatusBadge from "@/components/StatusBadge";
import { authFetch, publicFetch } from "@/lib/api";
import { AuthUser, Doctor, Session, Specialisation } from "@/lib/types";
import { createStompClient, safeJsonParse } from "@/lib/ws";

export default function SessionsPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [specialisations, setSpecialisations] = useState<Specialisation[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);

  const [doctorName, setDoctorName] = useState("");
  const [specialisationId, setSpecialisationId] = useState("");
  const [date, setDate] = useState("");
  const [sessionType, setSessionType] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadSessions(overrides?: {
    doctorName?: string;
    specialisationId?: string;
    date?: string;
    sessionType?: string;
  }) {
    setLoading(true);
    setError("");
    try {
      const nextDoctor = overrides?.doctorName ?? doctorName;
      const nextSpec = overrides?.specialisationId ?? specialisationId;
      const nextDate = overrides?.date ?? date;
      const nextType = overrides?.sessionType ?? sessionType;

      const params = new URLSearchParams();
      if (nextDoctor.trim()) params.set("doctorName", nextDoctor.trim());
      if (nextSpec) params.set("specialisationId", nextSpec);
      if (nextDate) params.set("date", nextDate);
      if (nextType) params.set("sessionType", nextType);

      const query = params.toString();
      const data = await publicFetch<Session[]>(
        `/api/sessions${query ? `?${query}` : ""}`
      );
      setSessions(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load channelling sessions"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    authFetch<AuthUser>("/api/auth/me").then(setUser).catch(() => {});
    publicFetch<Doctor[]>("/api/doctors").then(setDoctors).catch(() => {});
    publicFetch<Specialisation[]>("/api/specialisations")
      .then(setSpecialisations)
      .catch(() => {});
    publicFetch<Session[]>("/api/sessions")
      .then(setSessions)
      .catch((err: unknown) =>
        setError(
          err instanceof Error ? err.message : "Failed to load channelling sessions"
        )
      )
      .finally(() => setLoading(false));
  }, []);

  const sessionIdsKey = sessions.map((s) => s.id).join(",");
  useEffect(() => {
    if (!sessionIdsKey) return;
    const ids = sessionIdsKey.split(",").map(Number);
    const client = createStompClient(null, (c) => {
      ids.forEach((id) => {
        c.subscribe(`/topic/sessions/${id}/availability`, (msg) => {
          const update = safeJsonParse<{
            sessionId: number;
            bookedCount: number;
            numbersLeft: number;
            status: string;
          }>(msg);
          if (!update) return;
          setSessions((prev) =>
            prev.map((item) =>
              item.id === update.sessionId
                ? {
                    ...item,
                    bookedCount: update.bookedCount,
                    numbersLeft: update.numbersLeft,
                    status: update.status as Session["status"],
                  }
                : item
            )
          );
        });
      });
    });

    return () => {
      client.deactivate();
    };
  }, [sessionIdsKey]);

  return (
    <div className="min-h-screen bg-[#EEF4FB] text-[#13294B]">
      <Navbar user={user} />

      {/* Header Band */}
      <section
        className="border-b border-[#13294B]/10"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 70% 60% at 15% 15%, rgba(123,184,242,0.32), transparent 70%), radial-gradient(ellipse 65% 55% at 85% 20%, rgba(123,184,242,0.28), transparent 70%), linear-gradient(180deg, #EEF4FB 0%, #E1ECF8 100%)",
        }}
      >
        <div className="mx-auto max-w-7xl px-4 py-12 text-center sm:px-6 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#476285]">
            Lanka Care Hospital • Colombo
          </p>
          <h1 className="font-editorial mt-3 text-4xl font-medium tracking-tight text-[#13294B] sm:text-5xl">
            Channelling Sessions
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#334E6E] sm:text-base">
            Filter physical hospital visits and online consultations with
            real-time token availability updates.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
        {/* Search & Filter Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadSessions();
          }}
          className="glass-panel grid gap-3 rounded-3xl p-4 shadow-md sm:grid-cols-2 lg:grid-cols-5"
        >
          <select
            id="sessions-doctor-filter"
            name="doctorName"
            aria-label="Doctor"
            value={doctorName}
            onChange={(e) => {
              const chosen = e.target.value;
              setDoctorName(chosen);
              loadSessions({ doctorName: chosen });
            }}
            className="rounded-2xl border border-[#13294B]/15 bg-white/85 px-4 py-2.5 text-sm text-[#13294B] outline-none focus:border-[#1E4D8B]"
          >
            <option value="">All Doctors</option>
            {doctors
              .filter(
                (doc) =>
                  !specialisationId ||
                  String(doc.specialisationId) === specialisationId
              )
              .map((doc) => (
                <option key={doc.id} value={doc.displayName}>
                  {doc.displayName} ({doc.specialisationName})
                </option>
              ))}
          </select>

          <select
            id="sessions-spec-filter"
            name="specialisationId"
            aria-label="Specialisation"
            value={specialisationId}
            onChange={(e) => {
              const nextSpec = e.target.value;
              setSpecialisationId(nextSpec);
              let nextDoctor = doctorName;
              if (nextSpec) {
                const matched = doctors.find(
                  (d) => d.displayName === doctorName
                );
                if (matched && String(matched.specialisationId) !== nextSpec) {
                  nextDoctor = "";
                  setDoctorName("");
                }
              }
              loadSessions({
                specialisationId: nextSpec,
                doctorName: nextDoctor,
              });
            }}
            className="rounded-2xl border border-[#13294B]/15 bg-white/85 px-4 py-2.5 text-sm text-[#13294B] outline-none focus:border-[#1E4D8B]"
          >
            <option value="">All Specialisations</option>
            {specialisations.map((sp) => (
              <option key={sp.id} value={sp.id}>
                {sp.name}
              </option>
            ))}
          </select>

          <input
            id="sessions-date-filter"
            name="date"
            type="date"
            aria-label="Session date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-2xl border border-[#13294B]/15 bg-white/85 px-4 py-2.5 text-sm text-[#13294B] outline-none focus:border-[#1E4D8B]"
          />

          <select
            id="sessions-type-filter"
            name="sessionType"
            aria-label="Session type"
            value={sessionType}
            onChange={(e) => {
              const nextType = e.target.value;
              setSessionType(nextType);
              loadSessions({ sessionType: nextType });
            }}
            className="rounded-2xl border border-[#13294B]/15 bg-white/85 px-4 py-2.5 text-sm text-[#13294B] outline-none focus:border-[#1E4D8B]"
          >
            <option value="">All Types (Physical &amp; Online)</option>
            <option value="PHYSICAL">Physical Visit</option>
            <option value="ONLINE">Online Consultation</option>
          </select>

          <button
            type="submit"
            className="moss-pill rounded-2xl px-5 py-2.5 text-sm font-semibold shadow-sm"
          >
            Search Sessions <span className="arrow-nudge">↗</span>
          </button>
        </form>

        {/* Results Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-editorial text-2xl font-semibold text-[#13294B]">
              Available Sessions ({sessions.length})
            </h2>
            <span className="font-metrics rounded-full bg-[#D6E6F7] px-3 py-1 text-xs font-semibold text-[#1E4D8B]">
              Live Updates Active
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setDoctorName("");
              setSpecialisationId("");
              setDate("");
              setSessionType("");
              loadSessions({
                doctorName: "",
                specialisationId: "",
                date: "",
                sessionType: "",
              });
            }}
            className="text-xs font-semibold text-[#1E4D8B] hover:underline"
          >
            Reset Filters
          </button>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="glass-panel rounded-3xl p-12 text-center text-sm text-[#476285]">
            Loading channelling sessions...
          </div>
        ) : sessions.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center">
            <p className="font-semibold text-[#13294B]">
              No matching sessions found
            </p>
            <p className="mt-1 text-xs text-[#476285]">
              Try resetting your filters or selecting another date.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sessions.map((s) => {
              const pct =
                s.capacity > 0
                  ? Math.round((s.numbersLeft / s.capacity) * 100)
                  : 0;
              return (
                <div
                  key={s.id}
                  className="glass-panel flex flex-col justify-between rounded-[24px] p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-editorial text-lg font-semibold text-[#13294B]">
                          {s.doctorName}
                        </h3>
                        <p className="text-xs font-medium text-[#476285]">
                          {s.specialisationName}
                        </p>
                      </div>
                      <StatusBadge value={s.sessionType} />
                    </div>

                    <div className="mt-4 space-y-1.5 text-xs text-[#334E6E]">
                      <p>
                        <span className="font-semibold text-[#13294B]">
                          Date:
                        </span>{" "}
                        {s.sessionDate}
                      </p>
                      <p>
                        <span className="font-semibold text-[#13294B]">
                          Time:
                        </span>{" "}
                        {s.startTime} – {s.endTime}
                      </p>
                      <p>
                        <span className="font-semibold text-[#13294B]">
                          Location:
                        </span>{" "}
                        {s.sessionType === "ONLINE"
                          ? "Secure Online Consultation Room"
                          : `${s.roomNumber || "Room"} ${
                              s.roomName ? `(${s.roomName})` : ""
                            }`}
                      </p>
                      <p>
                        <span className="font-semibold text-[#13294B]">
                          Fee:
                        </span>{" "}
                        LKR {Number(s.consultationFee).toLocaleString()}
                      </p>
                    </div>

                    <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#13294B]/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#7BB8F2] to-[#1E4D8B]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#13294B]/10 pt-4">
                    <div>
                      <p className="font-metrics text-[11px] uppercase tracking-wider text-[#476285]">
                        Numbers Left
                      </p>
                      <p className="font-metrics text-xl font-bold text-[#13294B]">
                        {s.status === "CANCELLED" || s.status === "COMPLETED"
                          ? 0
                          : s.numbersLeft}{" "}
                        <span className="text-xs font-normal text-[#5B7494]">
                          / {s.capacity}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={s.status} />
                      <Link
                        href={`/sessions/${s.id}`}
                        className="moss-pill rounded-full px-4 py-2 text-xs font-semibold"
                      >
                        Book <span className="arrow-nudge">↗</span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <footer className="border-t border-[#13294B]/10 bg-[#E1ECF8]/60 py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-[#476285] sm:px-6 md:pr-44">
          <p className="font-medium text-[#13294B]">
            MediChannel — Lanka Care Hospital, Colombo
          </p>
          <p>
            24/7 Channelling Hotline:{" "}
            <a
              href="tel:+1122345678"
              className="font-metrics font-semibold text-[#1E4D8B] hover:underline"
            >
              +1122345678
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
