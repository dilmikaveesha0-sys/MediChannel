"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { authFetch, publicFetch } from "@/lib/api";
import { AuthUser, Doctor, Specialisation } from "@/lib/types";

const CARE_PILLARS = [
  {
    badge: "REAL-TIME QUEUE",
    title: "Live Serving Updates",
    description:
      "Patients follow the live token number being served and receive alerts when they are three numbers away, avoiding crowded waiting halls.",
  },
  {
    badge: "IN-CLINIC & REMOTE",
    title: "Physical & Online Care",
    description:
      "Channel consultants for in-person hospital suites or join private real-time online consultation rooms with instant digital prescriptions.",
  },
  {
    badge: "AES-256-GCM",
    title: "Strict Medical Privacy",
    description:
      "Personal details, visit reasons, chat history, diagnoses, and prescriptions are encrypted at rest and restricted strictly to you and your doctor.",
  },
  {
    badge: "COORDINATED STAFF",
    title: "Unified Hospital Workflow",
    description:
      "Dedicated portals connect Patients, Consultant Doctors, Reception/Managers, and IT Administrators with server-verified permissions.",
  },
];

const JOURNEY_STEPS = [
  {
    step: "01",
    title: "Choose a Specialist",
    detail:
      "Browse consultants by specialisation, session date, and physical or online availability.",
  },
  {
    step: "02",
    title: "Reserve Your Number",
    detail:
      "Receive a unique, guaranteed appointment token and an estimated consultation time automatically.",
  },
  {
    step: "03",
    title: "Track Live Progress",
    detail:
      "Watch live queue updates and session delay notifications directly from your dashboard.",
  },
  {
    step: "04",
    title: "Consult & Review",
    detail:
      "Complete your physical or online consultation and access your digital prescription anytime.",
  },
];

export default function AboutUsPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [doctorCount, setDoctorCount] = useState<number | null>(null);
  const [specCount, setSpecCount] = useState<number | null>(null);

  useEffect(() => {
    authFetch<AuthUser>("/api/auth/me").then(setUser).catch(() => {});
    publicFetch<Doctor[]>("/api/doctors")
      .then((list) => setDoctorCount(list.length))
      .catch(() => {});
    publicFetch<Specialisation[]>("/api/specialisations")
      .then((list) => setSpecCount(list.length))
      .catch(() => {});
  }, []);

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
        <div className="mx-auto max-w-6xl px-4 py-14 text-center sm:px-6 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#476285]">
            About Us • Lanka Care Hospital, Colombo
          </p>
          <h1 className="font-editorial mt-3 text-4xl font-medium leading-tight tracking-tight text-[#13294B] sm:text-5xl">
            Calm, Transparent Channelling
            <br />
            Built Around Patient Time
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#334E6E] sm:text-base">
            MediChannel is the official channelling and consultation platform of{" "}
            <strong className="font-semibold text-[#13294B]">
              Lanka Care Hospital, Colombo
            </strong>
            . Designed to replace manual phone registers and unpredictable wait
            times, it brings real-time queue visibility, guaranteed appointment
            numbers, and encrypted digital records into one calm workspace.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="glass-panel rounded-3xl p-5">
              <p className="font-metrics text-3xl font-bold text-[#1E4D8B]">
                {doctorCount !== null ? doctorCount : "3+"}
              </p>
              <p className="mt-1 text-xs font-medium text-[#476285]">
                Active Portal Consultants Listed
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-5">
              <p className="font-metrics text-3xl font-bold text-[#1E4D8B]">
                {specCount !== null ? specCount : "3+"}
              </p>
              <p className="mt-1 text-xs font-medium text-[#476285]">
                Clinical Specialisations Available
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-5">
              <p className="font-metrics text-3xl font-bold text-[#1E4D8B]">
                24 / 7
              </p>
              <p className="mt-1 text-xs font-medium text-[#476285]">
                Hotline Support:{" "}
                <a
                  href="tel:+1122345678"
                  className="font-semibold text-[#13294B] underline-offset-2 hover:underline"
                >
                  +1122345678
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6">
        {/* Core Care Pillars */}
        <section>
          <div className="mb-6">
            <h2 className="font-editorial text-2xl font-semibold text-[#13294B]">
              Why Patients &amp; Doctors Trust MediChannel
            </h2>
            <p className="mt-1 text-xs text-[#476285]">
              Every appointment, queue update, and medical note follows strict
              reliability and privacy standards
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {CARE_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="glass-panel rounded-[24px] p-6 shadow-sm"
              >
                <span className="font-metrics inline-block rounded-full bg-[#D6E6F7] px-3 py-1 text-[10px] font-semibold tracking-wider text-[#1E4D8B]">
                  {pillar.badge}
                </span>
                <h3 className="font-editorial mt-3 text-xl font-semibold text-[#13294B]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#334E6E]">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Patient Journey */}
        <section>
          <div className="mb-6">
            <h2 className="font-editorial text-2xl font-semibold text-[#13294B]">
              How Your Visit Works
            </h2>
            <p className="mt-1 text-xs text-[#476285]">
              From finding your consultant to receiving your prescription
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY_STEPS.map((item) => (
              <div
                key={item.step}
                className="glass-panel rounded-3xl p-5 shadow-sm"
              >
                <p className="font-metrics text-lg font-bold text-[#1E4D8B]">
                  {item.step}
                </p>
                <h3 className="font-editorial mt-2 text-base font-semibold text-[#13294B]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#334E6E]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Hospital Contact & CTA */}
        <section className="glass-panel flex flex-col justify-between gap-6 rounded-[28px] p-8 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#476285]">
              Visit or Contact Us
            </p>
            <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#13294B]">
              Lanka Care Hospital • Colombo
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#334E6E]">
              Channelling &amp; Reception Hotline:{" "}
              <a
                href="tel:+1122345678"
                className="font-metrics font-semibold text-[#1E4D8B] hover:underline"
              >
                +1122345678
              </a>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/#sessions-search"
              className="moss-pill rounded-full px-6 py-3 text-xs font-semibold shadow-sm"
            >
              Browse Channelling Sessions <span className="arrow-nudge">↗</span>
            </Link>
            {!user?.authenticated && (
              <Link
                href="/register"
                className="rounded-full border border-[#13294B]/20 bg-white/80 px-6 py-3 text-xs font-semibold text-[#13294B] transition hover:bg-white"
              >
                Patient Registration
              </Link>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#13294B]/10 bg-[#E1ECF8]/60 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-[#476285] sm:px-6 md:pr-44">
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
