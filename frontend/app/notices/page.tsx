"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { authFetch, publicFetch } from "@/lib/api";
import { AuthUser, NoticeItem } from "@/lib/types";

type NoticeCategory =
  | "ALL"
  | "CHRISTMAS_DISCOUNTS"
  | "JOINING_SPECIALISTS"
  | "VACANCIES"
  | "HOSPITAL_NEWS";

interface FeaturedUpdate {
  id: string;
  category: Exclude<NoticeCategory, "ALL">;
  badge: string;
  title: string;
  dateLabel: string;
  summary: string;
  highlight: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  imageAlt: string;
  imagePosition?: string;
  featured?: boolean;
}

const FEATURED_UPDATES: FeaturedUpdate[] = [
  {
    id: "xmas-wellness",
    category: "CHRISTMAS_DISCOUNTS",
    badge: "CHRISTMAS DISCOUNT • 25% OFF",
    title: "Christmas Family Wellness & Full Health Checkup Package",
    dateLabel: "Valid 1 – 31 December 2026",
    summary:
      "Celebrate a healthier holiday season with 25% off complete blood count, fasting blood sugar, lipid profile, ECG, and General Physician review.",
    highlight: "Save LKR 3,500 on bookings made during December",
    ctaLabel: "Book Checkup Session ↗",
    ctaHref: "/sessions",
    image: "/images/notices/christmas-wellness.jpg",
    imageAlt: "25% Off Family Wellness — Holiday Health Checkup",
    featured: true,
  },
  {
    id: "xmas-specialist",
    category: "CHRISTMAS_DISCOUNTS",
    badge: "FESTIVE OFFER • 20% OFF",
    title: "Christmas Cardiology & Dermatology Consultation Discount",
    dateLabel: "Valid 15 – 31 December 2026",
    summary:
      "Enjoy 20% off consultant channelling fees across both in-clinic physical visits and private online consultations.",
    highlight: "Available for all online and hospital reception bookings",
    ctaLabel: "View Eligible Sessions ↗",
    ctaHref: "/sessions",
    image: "/images/notices/christmas-offers-20.jpg",
    imageAlt:
      "20% Off Christmas Offers — Cardiology and Dermatology Consultant Channelling",
    featured: true,
  },
  {
    id: "specialist-pediatrics",
    category: "JOINING_SPECIALISTS",
    badge: "JOINING SOON",
    title: "Dr. Dilshan Jayasinghe — Consultant Paediatrician",
    dateLabel: "Starting January 2027",
    summary:
      "MBBS, MD (Paediatrics). Joining Lanka Care Hospital for weekday evening OPD child wellness clinics, immunisations, and online follow-ups.",
    highlight: "Schedule registrations opening soon",
    ctaLabel: "Explore Our Doctors ↗",
    ctaHref: "/doctors",
    image: "/images/notices/specialist-pediatrics.jpg",
    imageAlt: "Dr. Dilshan Jayasinghe, Consultant Paediatrician",
    imagePosition: "object-[50%_20%]",
  },
  {
    id: "specialist-endocrine",
    category: "JOINING_SPECIALISTS",
    badge: "VISITING SPECIALIST",
    title: "Dr. Nadeesha Wijesekera — Consultant Endocrinologist",
    dateLabel: "Commencing Weekend Clinics",
    summary:
      "MBBS, MD (Medicine). Specialising in diabetes management, thyroid disorders, and preventive metabolic care every Saturday morning.",
    highlight: "In-person Cardiology & Specialty Wing Suite",
    ctaLabel: "View Consultants ↗",
    ctaHref: "/doctors",
    image: "/images/notices/specialist-endocrine.jpg",
    imageAlt: "Dr. Nadeesha Wijesekera, Consultant Endocrinologist",
    imagePosition: "object-[50%_20%]",
  },
  {
    id: "vacancy-nurses",
    category: "VACANCIES",
    badge: "CAREER VACANCY",
    title: "Registered Staff Nurses — OPD, Emergency & Maternity",
    dateLabel: "Applications Open",
    summary:
      "Full-time and shift-based nursing roles for SLNC-registered nurses with compassionate patient care experience in busy clinical units.",
    highlight: "Call +1122345678 or inquire at Reception Desk",
    ctaLabel: "Call HR / Reception ↗",
    ctaHref: "tel:+1122345678",
    image: "/images/notices/vacancy-nurses.jpg",
    imageAlt: "Registered staff nurses at Lanka Care Hospital",
    imagePosition: "object-[50%_20%]",
  },
  {
    id: "vacancy-lab-pharmacy",
    category: "VACANCIES",
    badge: "CAREER VACANCY",
    title: "Medical Laboratory Technologist & Hospital Pharmacist",
    dateLabel: "Applications Open",
    summary:
      "Seeking qualified laboratory technologists for automated haematology/biochemistry testing and licensed pharmacists for 24/7 dispensing.",
    highlight: "Full-time positions at Lanka Care Hospital, Colombo",
    ctaLabel: "Learn About Us ↗",
    ctaHref: "/about",
    image: "/images/notices/vacancy-lab-pharmacy.jpg",
    imageAlt: "Medical laboratory and pharmacy workstation",
    imagePosition: "object-center",
  },
  {
    id: "news-holiday-hours",
    category: "HOSPITAL_NEWS",
    badge: "HOSPITAL NEWS",
    title: "24/7 Festive Season Emergency, Pharmacy & Hotline Coverage",
    dateLabel: "December 2026 – January 2027",
    summary:
      "Our Emergency Care unit, Pharmacy, Diagnostic Laboratory, and 24/7 channelling hotline (+1122345678) remain fully operational across all public holidays.",
    highlight: "Online consultations continue uninterrupted",
    ctaLabel: "Browse All Services ↗",
    ctaHref: "/services",
    image: "/images/notices/festive-care-24-7.jpg",
    imageAlt:
      "Hospital News Festive Care — 24/7 Emergency, Pharmacy, Lab & Hotline",
    featured: true,
  },
];

const CATEGORY_TABS: { key: NoticeCategory; label: string }[] = [
  { key: "ALL", label: "All Notices & News" },
  { key: "CHRISTMAS_DISCOUNTS", label: "Christmas Discounts" },
  { key: "JOINING_SPECIALISTS", label: "Joining Specialists" },
  { key: "VACANCIES", label: "Vacancies" },
  { key: "HOSPITAL_NEWS", label: "Hospital News" },
];

export default function NoticesPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [publicNotices, setPublicNotices] = useState<NoticeItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<NoticeCategory>("ALL");

  useEffect(() => {
    authFetch<AuthUser>("/api/auth/me").then(setUser).catch(() => {});
    publicFetch<NoticeItem[]>("/api/notices/public")
      .then(setPublicNotices)
      .catch(() => {});
  }, []);

  const visibleUpdates =
    activeCategory === "ALL"
      ? FEATURED_UPDATES
      : FEATURED_UPDATES.filter((item) => item.category === activeCategory);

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
            Hospital Notices, Offers &amp; News
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#334E6E] sm:text-base">
            Seasonal Christmas health discounts, newly joining specialist
            doctors, career vacancies, and official hospital announcements.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6">
        {/* Live Announcements from Manager Portal */}
        {publicNotices.length > 0 && (
          <section>
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-editorial text-2xl font-semibold text-[#13294B]">
                Official Hospital Announcements
              </h2>
              <span className="font-metrics rounded-full bg-[#D6E6F7] px-3 py-1 text-xs font-semibold text-[#1E4D8B]">
                Live Notice Board
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {publicNotices.map((notice) => (
                <div
                  key={notice.id}
                  className="glass-panel rounded-3xl border-[#7BB8F2]/60 bg-[#D6E6F7]/50 p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-editorial text-lg font-semibold text-[#13294B]">
                      {notice.title}
                    </h3>
                    <span className="font-metrics shrink-0 rounded-full bg-[#1E4D8B] px-2.5 py-0.5 text-[10px] font-semibold text-[#EEF4FB]">
                      OFFICIAL
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#334E6E]">
                    {notice.content}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Category Filter Tabs */}
        <section className="glass-panel flex flex-wrap items-center gap-2 rounded-3xl p-4 shadow-sm">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveCategory(tab.key)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                activeCategory === tab.key
                  ? "moss-pill shadow-sm"
                  : "border border-[#13294B]/15 bg-white/80 text-[#13294B] hover:bg-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </section>

        {/* Notices Cards */}
        {(() => {
          const featuredItems = visibleUpdates.filter((u) => u.featured);
          const standardItems = visibleUpdates.filter((u) => !u.featured);

          function renderCardContent(item: FeaturedUpdate, isFeatured: boolean) {
            const isDiscount = item.category === "CHRISTMAS_DISCOUNTS";
            const isExternalTel = item.ctaHref.startsWith("tel:");
            return (
              <div
                className={`flex flex-1 flex-col justify-between ${
                  isFeatured ? "h-full" : "p-6"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`font-metrics rounded-full px-3 py-1 text-[10px] font-bold tracking-wider ${
                        isDiscount
                          ? "bg-[#2563EB] text-white"
                          : "bg-[#D6E6F7] text-[#1E4D8B]"
                      }`}
                    >
                      {item.badge}
                    </span>
                    <span className="text-[11px] font-medium text-[#5B7494]">
                      {item.dateLabel}
                    </span>
                  </div>

                  <h2
                    className={`font-editorial mt-3 font-semibold text-[#13294B] ${
                      isFeatured ? "text-xl" : "text-lg"
                    }`}
                  >
                    {item.title}
                  </h2>

                  <p className="mt-2 text-xs leading-relaxed text-[#334E6E]">
                    {item.summary}
                  </p>
                </div>

                <div className="mt-5 border-t border-[#13294B]/10 pt-4">
                  <p className="text-[11px] font-semibold text-[#1E4D8B]">
                    {item.highlight}
                  </p>
                  <div className="mt-3">
                    {isExternalTel ? (
                      <a
                        href={item.ctaHref}
                        className="moss-pill inline-flex rounded-full px-4 py-2 text-xs font-semibold"
                      >
                        {item.ctaLabel}
                      </a>
                    ) : (
                      <Link
                        href={item.ctaHref}
                        className="moss-pill inline-flex rounded-full px-4 py-2 text-xs font-semibold"
                      >
                        {item.ctaLabel}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div className="space-y-8">
              {featuredItems.length > 0 && (
                <section
                  className={`grid gap-6 ${
                    featuredItems.length >= 3
                      ? "md:grid-cols-2 lg:grid-cols-3"
                      : "lg:grid-cols-2"
                  }`}
                >
                  {featuredItems.map((item) =>
                    featuredItems.length >= 3 ? (
                      <article
                        key={item.id}
                        className="glass-panel flex flex-col overflow-hidden rounded-[24px] shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md"
                      >
                        <div className="relative aspect-square w-full overflow-hidden border-b border-[#13294B]/10 bg-[#E1ECF8]">
                          <Image
                            src={item.image}
                            alt={item.imageAlt}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            className="object-cover"
                          />
                        </div>
                        {renderCardContent(item, false)}
                      </article>
                    ) : (
                      <article
                        key={item.id}
                        className="glass-panel grid items-center gap-5 overflow-hidden rounded-[24px] p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md sm:grid-cols-[210px_1fr]"
                      >
                        <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-[#13294B]/10 bg-[#E1ECF8]">
                          <Image
                            src={item.image}
                            alt={item.imageAlt}
                            fill
                            sizes="(max-width: 640px) 100vw, 210px"
                            className="object-cover"
                          />
                        </div>
                        {renderCardContent(item, true)}
                      </article>
                    )
                  )}
                </section>
              )}

              {standardItems.length > 0 && (
                <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                  {standardItems.map((item) => (
                    <article
                      key={item.id}
                      className="glass-panel flex flex-col overflow-hidden rounded-[24px] shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md"
                    >
                      <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-[#C5DCF5] to-[#6C9BD2]">
                        <Image
                          src={item.image}
                          alt={item.imageAlt}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className={`object-cover ${item.imagePosition || "object-center"}`}
                        />
                      </div>
                      {renderCardContent(item, false)}
                    </article>
                  ))}
                </section>
              )}
            </div>
          );
        })()}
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
