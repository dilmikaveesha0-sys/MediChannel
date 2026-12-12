"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import StatusBadge from "@/components/StatusBadge";
import { authFetch, publicFetch } from "@/lib/api";
import { AuthUser, Doctor, Session, Specialisation } from "@/lib/types";

function getDoctorInitials(name: string): string {
  const cleaned = name.replace(/^dr\.?\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function DoctorsPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [specialisations, setSpecialisations] = useState<Specialisation[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSpec, setSelectedSpec] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    authFetch<AuthUser>("/api/auth/me").then(setUser).catch(() => {});

    Promise.all([
      publicFetch<Doctor[]>("/api/doctors"),
      publicFetch<Specialisation[]>("/api/specialisations"),
      publicFetch<Session[]>("/api/sessions"),
    ])
      .then(([docList, specList, sessionList]) => {
        setDoctors(docList);
        setSpecialisations(specList);
        setSessions(sessionList);
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : "Failed to load doctor profiles"
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredDoctors = doctors.filter((doc) => {
    const matchesSpec =
      !selectedSpec || String(doc.specialisationId) === selectedSpec;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      doc.displayName.toLowerCase().includes(q) ||
      doc.specialisationName.toLowerCase().includes(q) ||
      doc.qualifications.toLowerCase().includes(q) ||
      doc.slmcNumber.toLowerCase().includes(q);
    return matchesSpec && matchesQuery;
  });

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
            Consultant Doctors &amp; Profiles
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#334E6E] sm:text-base">
            Explore our registered specialists, SLMC credentials, clinical
            backgrounds, consultation fees, and upcoming sessions.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
        {/* Filter Bar */}
        <section className="glass-panel flex flex-col gap-4 rounded-3xl p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedSpec("")}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                selectedSpec === ""
                  ? "moss-pill shadow-sm"
                  : "border border-[#13294B]/15 bg-white/80 text-[#13294B] hover:bg-white"
              }`}
            >
              All Specialisations
            </button>
            {specialisations.map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => setSelectedSpec(String(sp.id))}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  selectedSpec === String(sp.id)
                    ? "moss-pill shadow-sm"
                    : "border border-[#13294B]/15 bg-white/80 text-[#13294B] hover:bg-white"
                }`}
              >
                {sp.name}
              </button>
            ))}
          </div>

          <div className="w-full lg:w-72">
            <input
              id="doctor-profile-search"
              name="searchQuery"
              type="text"
              aria-label="Filter doctor profiles"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by name, SLMC, degree..."
              className="w-full rounded-2xl border border-[#13294B]/15 bg-white/90 px-4 py-2.5 text-sm text-[#13294B] outline-none focus:border-[#1E4D8B]"
            />
          </div>
        </section>

        {error && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800">
            {error}
          </div>
        )}

        {/* Doctor Profiles Grid */}
        {loading ? (
          <div className="glass-panel rounded-3xl p-12 text-center text-sm text-[#476285]">
            Loading consultant doctor profiles...
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center">
            <p className="font-semibold text-[#13294B]">
              No matching doctor profiles found
            </p>
            <p className="mt-1 text-xs text-[#476285]">
              Try selecting All Specialisations or clearing your search filter.
            </p>
          </div>
        ) : (
          <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredDoctors.map((doc) => {
              const docSessions = sessions.filter(
                (s) =>
                  s.doctorId === doc.id &&
                  (s.status === "SCHEDULED" ||
                    s.status === "OPEN" ||
                    s.status === "IN_PROGRESS")
              );
              return (
                <article
                  key={doc.id}
                  className="glass-panel flex flex-col justify-between rounded-[26px] p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div className="font-metrics flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#1E4D8B] text-sm font-bold text-[#EEF4FB] shadow-sm">
                          {getDoctorInitials(doc.displayName)}
                        </div>
                        <div>
                          <h2 className="font-editorial text-xl font-semibold text-[#13294B]">
                            {doc.displayName}
                          </h2>
                          <p className="text-xs font-semibold text-[#1E4D8B]">
                            {doc.specialisationName}
                          </p>
                        </div>
                      </div>

                      <span className="font-metrics shrink-0 rounded-full bg-[#D6E6F7] px-2.5 py-1 text-[11px] font-semibold text-[#1E4D8B]">
                        {doc.slmcNumber}
                      </span>
                    </div>

                    <div className="mt-4 rounded-2xl border border-[#13294B]/10 bg-white/60 p-3.5">
                      <p className="font-metrics text-[10px] font-semibold uppercase tracking-wider text-[#476285]">
                        Qualifications
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-[#13294B]">
                        {doc.qualifications}
                      </p>
                      {doc.bio && (
                        <p className="mt-2 text-xs leading-relaxed text-[#334E6E]">
                          {doc.bio}
                        </p>
                      )}
                    </div>

                    {/* Upcoming Sessions for this Doctor */}
                    <div className="mt-4">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="font-metrics text-[11px] font-semibold uppercase tracking-wider text-[#476285]">
                          Upcoming Sessions ({docSessions.length})
                        </p>
                      </div>

                      {docSessions.length === 0 ? (
                        <p className="rounded-2xl border border-[#13294B]/10 bg-white/40 px-3 py-2.5 text-xs text-[#5B7494]">
                          No active sessions scheduled yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {docSessions.slice(0, 3).map((s) => (
                            <div
                              key={s.id}
                              className="flex items-center justify-between gap-2 rounded-2xl border border-[#13294B]/10 bg-white/75 px-3 py-2 text-xs"
                            >
                              <div>
                                <p className="font-semibold text-[#13294B]">
                                  {s.sessionDate} • {s.startTime.slice(0, 5)}
                                </p>
                                <p className="text-[11px] text-[#476285]">
                                  {s.sessionType === "ONLINE"
                                    ? "Online Room"
                                    : s.roomNumber || "Clinic Room"}{" "}
                                  • {s.numbersLeft} slots left
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <StatusBadge value={s.sessionType} />
                                <Link
                                  href={`/sessions/${s.id}`}
                                  className="moss-pill rounded-full px-3 py-1 text-[11px] font-semibold"
                                >
                                  Book ↗
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#13294B]/10 pt-4">
                    <div>
                      <p className="font-metrics text-[10px] uppercase tracking-wider text-[#476285]">
                        Consultation Fee
                      </p>
                      <p className="font-metrics text-base font-bold text-[#13294B]">
                        LKR {Number(doc.consultationFee).toLocaleString()}
                      </p>
                    </div>
                    <Link
                      href="/sessions"
                      className="rounded-full border border-[#13294B]/20 bg-white/80 px-4 py-2 text-xs font-semibold text-[#13294B] transition hover:bg-white"
                    >
                      All Sessions ↗
                    </Link>
                  </div>
                </article>
              );
            })}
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
