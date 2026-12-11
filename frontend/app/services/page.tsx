"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { authFetch } from "@/lib/api";
import { AuthUser } from "@/lib/types";

const HOSPITAL_SERVICES = [
  {
    number: "01",
    title: "1. OPD Services",
    description:
      "Professional medical consultations and treatments for patients.",
    image: "/images/services/opd.jpg",
    alt: "OPD consultation services at Lanka Care Hospital",
    objectPosition: "object-center",
  },
  {
    number: "02",
    title: "2. Emergency Care",
    description:
      "24/7 emergency medical care for urgent health conditions.",
    image: "/images/services/emergency.jpg",
    alt: "24/7 Emergency medical care unit",
    objectPosition: "object-center",
  },
  {
    number: "03",
    title: "3. Laboratory Services",
    description:
      "Accurate blood tests and medical laboratory investigations.",
    image: "/images/services/lab.jpg",
    alt: "Clinical medical laboratory and blood testing facilities",
    objectPosition: "object-center",
  },
  {
    number: "04",
    title: "4. Radiology & Imaging",
    description:
      "Advanced X-ray, ultrasound and diagnostic imaging services.",
    image: "/images/services/radiology.jpg",
    alt: "Radiology and diagnostic imaging suite",
    objectPosition: "object-center",
  },
  {
    number: "05",
    title: "5. Maternity Care",
    description: "Quality healthcare for mothers and newborn babies.",
    image: "/images/services/maternity.jpg",
    alt: "Maternity and newborn care for mothers and babies",
    objectPosition: "object-[50%_20%]",
  },
  {
    number: "06",
    title: "6. Pharmacy Services",
    description:
      "Access to prescribed medicines and pharmaceutical care.",
    image: "/images/services/pharmacy.jpg",
    alt: "Hospital pharmacy dispensing prescribed medicines",
    objectPosition: "object-center",
  },
  {
    number: "07",
    title: "7. Inpatient Care",
    description:
      "Comfortable hospital accommodation and professional nursing care.",
    image: "/images/services/inpatient.jpg",
    alt: "Modern hospital inpatient room and nursing care",
    objectPosition: "object-center",
  },
  {
    number: "08",
    title: "8. Physiotherapy",
    description:
      "Rehabilitation and physical therapy to improve mobility and recovery.",
    image: "/images/services/physio.jpg",
    alt: "Physiotherapist assisting a patient during rehabilitation therapy",
    objectPosition: "object-[50%_20%]",
  },
];

export default function OurServicesPage() {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    authFetch<AuthUser>("/api/auth/me").then(setUser).catch(() => {});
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
        <div className="mx-auto max-w-7xl px-4 py-12 text-center sm:px-6 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#476285]">
            Lanka Care Hospital • Colombo
          </p>
          <h1 className="font-editorial mt-3 text-4xl font-medium tracking-tight text-[#13294B] sm:text-5xl">
            Our Services
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#334E6E] sm:text-base">
            Comprehensive outpatient, diagnostic, emergency, maternity,
            pharmacy, inpatient, and rehabilitation care under one roof.
          </p>
        </div>
      </section>

      {/* Services Grid */}
      <main className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6">
        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOSPITAL_SERVICES.map((service) => (
            <article
              key={service.number}
              className="glass-panel group flex flex-col overflow-hidden rounded-[24px] shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md"
            >
              <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-[#C5DCF5] to-[#6C9BD2]">
                <Image
                  src={service.image}
                  alt={service.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className={`object-cover ${service.objectPosition} transition duration-500 group-hover:scale-[1.04]`}
                />
                <span className="font-metrics absolute left-3 top-3 rounded-full bg-[#13294B]/80 px-2.5 py-0.5 text-[11px] font-bold text-[#EEF4FB] backdrop-blur">
                  {service.number}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h2 className="font-editorial text-lg font-semibold text-[#13294B]">
                    {service.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#334E6E]">
                    {service.description}
                  </p>
                </div>

                <div className="mt-4 border-t border-[#13294B]/10 pt-3">
                  <Link
                    href="/#sessions-search"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E4D8B] hover:underline"
                  >
                    Channel a Doctor <span>↗</span>
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </section>

        {/* CTA Banner */}
        <section className="glass-panel flex flex-col justify-between gap-6 rounded-[28px] p-8 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#476285]">
              Need Immediate Assistance or Channelling?
            </p>
            <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#13294B]">
              Book a Consultant or Call Our 24/7 Emergency Desk
            </h2>
            <p className="mt-2 text-xs text-[#334E6E]">
              24/7 Channelling &amp; Emergency Hotline:{" "}
              <a
                href="tel:+1122345678"
                className="font-metrics font-bold text-[#1E4D8B] hover:underline"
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
              Find &amp; Book a Session <span className="arrow-nudge">↗</span>
            </Link>
            <Link
              href="/about"
              className="rounded-full border border-[#13294B]/20 bg-white/80 px-6 py-3 text-xs font-semibold text-[#13294B] transition hover:bg-white"
            >
              About Lanka Care
            </Link>
          </div>
        </section>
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
