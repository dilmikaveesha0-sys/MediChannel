"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { authFetch } from "@/lib/api";
import { AuthUser } from "@/lib/types";

export default function DashboardRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    authFetch<AuthUser>("/api/auth/me").then((u) => {
      if (!u.authenticated) {
        router.replace("/login");
        return;
      }
      if (u.role === "ADMIN") router.replace("/admin");
      else if (u.role === "MANAGER") router.replace("/manager");
      else if (u.role === "DOCTOR") router.replace("/doctor");
      else router.replace("/patient");
    });
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#EEF0E4] text-sm text-[#535E49]">
      Redirecting to your MediChannel portal...
    </main>
  );
}
