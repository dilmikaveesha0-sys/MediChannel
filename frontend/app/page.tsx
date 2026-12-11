"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import StatusBadge from "@/components/StatusBadge";
import { authFetch, publicFetch } from "@/lib/api";
import {
  AuthUser,
  Doctor,
  FeedbackItem,
  NoticeItem,
  Session,
  Specialisation,
} from "@/lib/types";
import { createStompClient, safeJsonParse } from "@/lib/ws";

const CARD_IMG_1 = "/images/card-queue.jpg";
const CARD_IMG_2 = "/images/card-security.jpg";
const CARD_IMG_3 = "/images/card-telemed.jpg";

const QUEUE_BARS = [
  { day: "M", pct: 64 },
  { day: "T", pct: 74 },
  { day: "W", pct: 57 },
  { day: "T", pct: 78 },
  { day: "F", pct: 68 },
  { day: "S", pct: 56 },
  { day: "S", pct: 65 },
];

export default function HomePage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [specialisations, setSpecialisations] = useState<Specialisation[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);

  const [doctorName, setDoctorName] = useState("");
  const [specialisationId, setSpecialisationId] = useState("");
  const [date, setDate] = useState("");
  const [sessionType, setSessionType] = useState("");
  const [doctorsLoading, setDoctorsLoading] = useState(true);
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
    publicFetch<Specialisation[]>("/api/specialisations")
      .then(setSpecialisations)
      .catch(() => {});
    publicFetch<Doctor[]>("/api/doctors")
      .then(setDoctors)
      .catch(() => {})
      .finally(() => setDoctorsLoading(false));
    publicFetch<NoticeItem[]>("/api/notices/public")
      .then(setNotices)
      .catch(() => {});
    publicFetch<FeedbackItem[]>("/api/feedback/approved")
      .then(setFeedbackList)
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

  // Subscribe to live availability updates for visible sessions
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

      {/* Soft Blue Hero Section */}
      <section
        className="relative overflow-hidden border-b border-[#13294B]/10 bg-[#EEF4FB]"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 70% 60% at 10% 15%, rgba(123,184,242,0.34), transparent 70%), radial-gradient(ellipse 65% 55% at 90% 20%, rgba(123,184,242,0.3), transparent 70%), linear-gradient(180deg, #EEF4FB 0%, #E1ECF8 100%)",
        }}
      >
        <div className="mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 sm:pt-16">
          <div className="mx-auto max-w-3xl text-center">
            <p className="anim-rise-1 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#476285]">
              <span>Lanka Care Hospital • Colombo</span>
              <a
                href="tel:+1122345678"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-3 py-1 text-[11px] font-bold tracking-wider text-white shadow-sm shadow-[#2563EB]/25 ring-2 ring-[#93C5FD]/60 transition hover:bg-[#1D4ED8]"
              >
                Hotline: +1122345678
              </a>
            </p>
            <h1 className="font-editorial anim-rise-1 mt-3 text-4xl font-medium leading-[1.12] tracking-tight text-[#13294B] sm:text-5xl lg:text-[54px]">
              Smarter Hospital Care,
              <br />
              Calm &amp; Connected
            </h1>
            <p className="anim-rise-2 mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#334E6E] sm:text-base">
              Book physical or online doctor consultations, follow the live
              channelling queue, and consult securely — anytime, anywhere.
            </p>

            <div className="anim-rise-3 mt-7 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#sessions-search"
                className="moss-pill inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold shadow-md"
              >
                Find a Doctor Today <span className="arrow-nudge">↗</span>
              </a>
              {!user?.authenticated && (
                <Link
                  href="/register"
                  className="rounded-full border border-[#13294B]/20 bg-white/75 px-6 py-3 text-sm font-semibold text-[#13294B] backdrop-blur transition hover:-translate-y-0.5 hover:bg-white"
                >
                  Patient Registration
                </Link>
              )}
            </div>
          </div>

          {/* Three Frosted-Glass Portrait Feature Cards */}
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {/* Card 1: Live Queue */}
            <div className="anim-card-1 group relative h-[350px] overflow-hidden rounded-[24px] border border-white/80 bg-gradient-to-br from-[#D6E6F7] to-[#7BB8F2]/50 p-2 shadow-lg transition duration-300 hover:-translate-y-1">
              <div className="relative h-full w-full overflow-hidden rounded-[18px] bg-gradient-to-br from-[#C5DCF5] to-[#6C9BD2]">
                <Image
                  src={CARD_IMG_1}
                  alt="Lanka Care Hospital reception and waiting lounge with live queue screens"
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover object-center transition duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F2747]/80 via-[#0F2747]/20 to-transparent" />
                <div className="glass-card-dark absolute inset-x-3 bottom-3 rounded-2xl p-4 text-white">
                  <div className="flex items-center justify-between">
                    <span className="font-metrics text-sm font-semibold">
                      Live Queue
                    </span>
                    <span className="font-metrics rounded-full bg-[#7BB8F2]/30 px-2 py-0.5 text-[10px] font-semibold text-[#EEF4FB]">
                      REAL-TIME WS
                    </span>
                  </div>
                  <div className="mt-3 flex h-14 items-end justify-between gap-2 px-1">
                    {QUEUE_BARS.map((b, idx) => (
                      <div
                        key={idx}
                        className="flex flex-1 flex-col items-center gap-1"
                      >
                        <div className="flex h-10 w-full items-end justify-center">
                          <div
                            className="anim-bar w-2 rounded-full bg-gradient-to-t from-[#7BB8F2] to-white/95"
                            style={{ height: `${b.pct}%` }}
                          />
                        </div>
                        <span className="font-metrics text-[10px] text-white/80">
                          {b.day}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-white/85">
                    Live &ldquo;Now Serving&rdquo; &amp; 3-away alerts without waiting rooms
                  </p>
                </div>
              </div>
            </div>

            {/* Card 2: Encrypted Care */}
            <div className="anim-card-2 group relative h-[350px] overflow-hidden rounded-[24px] border border-white/80 bg-gradient-to-br from-[#D6E6F7] to-[#7BB8F2]/50 p-2 shadow-lg transition duration-300 hover:-translate-y-1">
              <div className="relative h-full w-full overflow-hidden rounded-[18px] bg-gradient-to-br from-[#C5DCF5] to-[#6C9BD2]">
                <Image
                  src={CARD_IMG_2}
                  alt="Clinical specialist reviewing laboratory diagnostics and encrypted records"
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover object-[35%_18%] transition duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F2747]/75 via-transparent to-transparent" />
                <div className="glass-card-dark absolute inset-x-3 bottom-3 rounded-2xl p-4 text-white">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-metrics text-2xl font-bold tracking-tight">
                      AES-256-GCM
                    </span>
                    <span className="font-metrics rounded-full bg-[#7BB8F2]/30 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#EEF4FB]">
                      PRIVACY PROTECTED
                    </span>
                  </div>
                  <p className="font-metrics mt-1 text-xs font-medium text-white/90">
                    Medical Records · Prescriptions · Chat
                  </p>
                  <p className="mt-1.5 text-[11px] text-white/80">
                    Encrypted at rest; visible only to you &amp; your treating doctor
                  </p>
                </div>
              </div>
            </div>

            {/* Card 3: Physical Consultations */}
            <div className="anim-card-3 group relative h-[350px] overflow-hidden rounded-[24px] border border-white/80 bg-gradient-to-br from-[#D6E6F7] to-[#7BB8F2]/50 p-2 shadow-lg transition duration-300 hover:-translate-y-1 sm:col-span-2 lg:col-span-1">
              <div className="relative h-full w-full overflow-hidden rounded-[18px] bg-gradient-to-br from-[#C5DCF5] to-[#6C9BD2]">
                <Image
                  src={CARD_IMG_3}
                  alt="Consultant doctor meeting with a patient in a consultation room"
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover object-[50%_20%] transition duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F2747]/80 via-[#0F2747]/15 to-transparent" />
                <div className="glass-card-dark absolute inset-x-3 bottom-3 rounded-2xl p-4 text-white">
                  <div className="flex items-center justify-between">
                    <span className="font-metrics text-sm font-semibold">
                      Physical Consultations
                    </span>
                    <span className="font-metrics text-xs text-[#7BB8F2]">
                      1h cutoff
                    </span>
                  </div>
                  <svg
                    viewBox="0 0 260 54"
                    className="mt-2 h-12 w-full overflow-visible"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="blueArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
                        <stop offset="100%" stopColor="#7BB8F2" stopOpacity="0.05" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,34 L43,35 L86,42 L130,33 L173,44 L216,12 L260,20 L260,54 L0,54 Z"
                      fill="url(#blueArea)"
                    />
                    <path
                      d="M0,34 L43,35 L86,42 L130,33 L173,44 L216,12 L260,20"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <p className="mt-1 text-[11px] text-white/85">
                    In-clinic doctor–patient consultations with digital prescriptions
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Live Sessions */}
      <main className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6">
        <section id="sessions-search" className="scroll-mt-20">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadSessions();
            }}
            className="glass-panel grid gap-3 rounded-3xl p-4 shadow-md sm:grid-cols-2 lg:grid-cols-5"
          >
            <select
              id="select-doctor-name"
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
              id="select-specialisation"
              name="specialisationId"
              aria-label="Specialisation"
              value={specialisationId}
              onChange={(e) => {
                const nextSpec = e.target.value;
                setSpecialisationId(nextSpec);
                if (nextSpec) {
                  const matched = doctors.find((d) => d.displayName === doctorName);
                  if (matched && String(matched.specialisationId) !== nextSpec) {
                    setDoctorName("");
                  }
                }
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
              id="filter-date"
              name="date"
              type="date"
              aria-label="Session date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-2xl border border-[#13294B]/15 bg-white/85 px-4 py-2.5 text-sm text-[#13294B] outline-none focus:border-[#1E4D8B]"
            />

            <select
              id="select-session-type"
              name="sessionType"
              aria-label="Session type"
              value={sessionType}
              onChange={(e) => setSessionType(e.target.value)}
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

          {/* Hospital Notices */}
          {notices.length > 0 && (
            <div id="notices-section" className="mt-8 grid gap-4 md:grid-cols-2">
              {notices.map((n) => (
                <div
                  key={n.id}
                  className="glass-panel rounded-3xl border-[#7BB8F2]/60 bg-[#D6E6F7]/60 p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-editorial text-base font-semibold text-[#13294B]">
                      {n.title}
                    </h2>
                    <span className="font-metrics rounded-full bg-[#1E4D8B]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1E4D8B]">
                      Notice
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#334E6E]">
                    {n.content}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Sessions Grid */}
          <div className="mt-10">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#13294B]">
                  Available Channelling Sessions
                </h2>
                <p className="text-xs text-[#476285]">
                  Numbers left update automatically in real time
                </p>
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
              <div className="mb-4 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800">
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
                  Try clearing your filters or selecting another date.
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
                            {s.status === "CANCELLED" ||
                            s.status === "COMPLETED"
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
          </div>
        </section>

        {/* Doctors & Professions Directory */}
        <section id="doctors-directory" className="scroll-mt-20">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#13294B]">
                Our Consultant Doctors &amp; Specialisations
              </h2>
              <p className="text-xs text-[#476285]">
                Select a specialist to filter available channelling sessions
              </p>
            </div>
            <span className="font-metrics rounded-full bg-[#D6E6F7] px-3 py-1 text-xs font-semibold text-[#1E4D8B]">
              {doctors.length} {doctors.length === 1 ? "Doctor" : "Doctors"}
            </span>
          </div>

          {doctorsLoading ? (
            <div className="glass-panel rounded-3xl p-8 text-center text-sm text-[#476285]">
              Loading consultant doctors...
            </div>
          ) : doctors.length === 0 ? (
            <div className="glass-panel rounded-3xl p-8 text-center text-sm text-[#476285]">
              No doctors are listed yet.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doc) => (
                <div
                  key={doc.id}
                  className="glass-panel flex flex-col justify-between rounded-[24px] p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-editorial text-lg font-semibold text-[#13294B]">
                          {doc.displayName}
                        </h3>
                        <p className="mt-0.5 text-xs font-semibold text-[#1E4D8B]">
                          {doc.specialisationName}
                        </p>
                      </div>
                      <span className="font-metrics shrink-0 rounded-full bg-[#D6E6F7] px-2.5 py-1 text-[11px] font-semibold text-[#1E4D8B]">
                        {doc.slmcNumber}
                      </span>
                    </div>

                    <p className="mt-2 text-xs font-medium text-[#476285]">
                      {doc.qualifications}
                    </p>
                    {doc.bio && (
                      <p className="mt-2 text-xs leading-relaxed text-[#334E6E]">
                        {doc.bio}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#13294B]/10 pt-4">
                    <div>
                      <p className="font-metrics text-[10px] uppercase tracking-wider text-[#476285]">
                        Consultation Fee
                      </p>
                      <p className="font-metrics text-sm font-bold text-[#13294B]">
                        LKR {Number(doc.consultationFee).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDoctorName(doc.displayName);
                        setSpecialisationId(String(doc.specialisationId));
                        loadSessions({
                          doctorName: doc.displayName,
                          specialisationId: String(doc.specialisationId),
                        });
                        document
                          .getElementById("sessions-search")
                          ?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="moss-pill rounded-full px-4 py-2 text-xs font-semibold"
                    >
                      View Sessions <span className="arrow-nudge">↗</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Patient Feedback */}
        {feedbackList.length > 0 && (
          <section>
            <h2 className="font-editorial mb-4 text-2xl font-semibold text-[#13294B]">
              Patient Reflections
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {feedbackList.slice(0, 6).map((f) => (
                <div
                  key={f.id}
                  className="glass-panel rounded-3xl p-5 shadow-sm"
                >
                  <p className="text-sm font-bold text-[#1E4D8B]">
                    {"★".repeat(f.rating)}
                    {"☆".repeat(5 - f.rating)}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#334E6E]">
                    {f.comment || "Calm and attentive consultation experience."}
                  </p>
                </div>
              ))}
            </div>
          </section>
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
