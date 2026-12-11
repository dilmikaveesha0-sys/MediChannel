"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authFetch } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [pendingRole, setPendingRole] = useState<string>("");
  const [newPassword, setNewPassword] = useState("");

  function redirectForRole(role: string) {
    const r = role.toUpperCase();
    if (r === "ADMIN") router.push("/admin");
    else if (r === "MANAGER") router.push("/manager");
    else if (r === "DOCTOR") router.push("/doctor");
    else router.push("/patient");
    router.refresh();
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await authFetch<{
        userId: number;
        role: string;
        mustChangePassword: boolean;
      }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (data.mustChangePassword) {
        setPendingRole(data.role);
        setMustChangePassword(true);
        return;
      }

      redirectForRole(data.role);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await authFetch("/api/proxy/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ newPassword }),
      });
      redirectForRole(pendingRole);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to update password"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      className="flex min-h-screen items-center justify-center bg-[#EEF4FB] p-4"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 70% 60% at 10% 15%, rgba(123,184,242,0.32), transparent 70%), radial-gradient(ellipse 65% 55% at 90% 85%, rgba(123,184,242,0.28), transparent 70%)",
      }}
    >
      <div className="glass-panel grid w-full max-w-4xl overflow-hidden rounded-[28px] shadow-2xl md:grid-cols-2">
        <section className="flex flex-col justify-between bg-[#1E4D8B] p-10 text-[#EEF4FB]">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <svg
                width="26"
                height="26"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="text-[#7BB8F2]"
              >
                <circle cx="14" cy="14" r="5" fill="currentColor" />
                <line x1="14" y1="2" x2="14" y2="5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="14" y1="22.5" x2="14" y2="26" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="2" y1="14" x2="5.5" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="22.5" y1="14" x2="26" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="5.5" y1="5.5" x2="8" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="20" y1="20" x2="22.5" y2="22.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="22.5" y1="5.5" x2="20" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="8" y1="20" x2="5.5" y2="22.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span className="font-editorial text-xl font-semibold">
                MediChannel
              </span>
            </Link>
            <h1 className="font-editorial mt-10 text-3xl font-medium leading-tight">
              Lanka Care Hospital Portal
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#D6E6F7]">
              Sign in to manage appointments, follow the live queue, conduct
              encrypted online consultations, or administer hospital operations.
            </p>
          </div>
          <p className="mt-8 text-xs text-[#7BB8F2]">
            Protected by HTTP-only cookies &amp; AES-256-GCM encryption
          </p>
        </section>

        <section className="bg-white/75 p-8 sm:p-10">
          {mustChangePassword ? (
            <form onSubmit={handleChangePassword} className="space-y-5">
              <h2 className="font-editorial text-2xl font-semibold text-[#13294B]">
                Change Temporary Password
              </h2>
              <p className="text-xs text-[#476285]">
                Your account requires a new password before continuing. Use 8+
                characters with a letter, number, and symbol.
              </p>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#13294B]">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-2xl border border-[#13294B]/20 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#1E4D8B]"
                />
              </div>

              {error && (
                <p className="rounded-2xl bg-rose-100 p-3 text-xs font-medium text-rose-800">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="moss-pill w-full rounded-full py-3 text-sm font-semibold disabled:opacity-50"
              >
                {loading ? "Updating..." : "Update Password & Continue ↗"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#13294B]">
                  Welcome Back
                </h2>
                <p className="mt-1 text-xs text-[#476285]">
                  Enter your registered email and password.
                </p>
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-semibold text-[#13294B]"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-2xl border border-[#13294B]/20 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#1E4D8B]"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-semibold text-[#13294B]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-2xl border border-[#13294B]/20 bg-white px-4 py-2.5 pr-16 text-sm outline-none focus:border-[#1E4D8B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#1E4D8B]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-2xl bg-rose-100 p-3 text-xs font-medium text-rose-800"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="moss-pill w-full rounded-full py-3 text-sm font-semibold disabled:opacity-50"
              >
                {loading ? "Signing In..." : "Sign In ↗"}
              </button>

              <p className="text-center text-xs text-[#476285]">
                New patient?{" "}
                <Link
                  href="/register"
                  className="font-semibold text-[#1E4D8B] hover:underline"
                >
                  Create an account
                </Link>
              </p>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
