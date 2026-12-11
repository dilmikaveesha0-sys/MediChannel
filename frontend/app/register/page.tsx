"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import FormField from "@/components/FormField";
import { ApiError, authFetch } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: "",
    nic: "",
    dateOfBirth: "",
    gender: "MALE",
    phone: "",
    email: "",
    address: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");
  const [loading, setLoading] = useState(false);

  function validateClient(): Record<string, string> {
    const errs: Record<string, string> = {};
    if (!form.fullName.trim()) errs.fullName = "Full name is required";
    if (!/^(?:[0-9]{9}[VvXx]|[0-9]{12})$/.test(form.nic.trim())) {
      errs.nic = "NIC must be 9 digits + V/X or 12 digits";
    }
    if (!form.dateOfBirth || new Date(form.dateOfBirth) >= new Date()) {
      errs.dateOfBirth = "Date of birth must be in the past";
    }
    if (!/^07[0-9]{8}$/.test(form.phone.trim())) {
      errs.phone = "Phone must be in 07XXXXXXXX format";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = "Valid email is required";
    }
    if (!/^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,72}$/.test(form.password)) {
      errs.password = "8+ chars with a letter, a number, and a symbol";
    }
    return errs;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setGeneralError("");
    const clientErrs = validateClient();
    setFieldErrors(clientErrs);
    if (Object.keys(clientErrs).length > 0) return;

    setLoading(true);
    try {
      await authFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(form),
      });
      router.push("/patient");
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setGeneralError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setGeneralError("Registration failed");
      }
    } finally {
      setLoading(false);
    }
  }

  const inputCls =
    "w-full rounded-2xl border border-[#13294B]/20 bg-white px-4 py-2.5 text-sm text-[#13294B] outline-none focus:border-[#1E4D8B]";

  return (
    <main
      className="flex min-h-screen items-center justify-center bg-[#EEF4FB] p-4"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 70% 60% at 10% 15%, rgba(123,184,242,0.32), transparent 70%), radial-gradient(ellipse 65% 55% at 90% 85%, rgba(123,184,242,0.28), transparent 70%)",
      }}
    >
      <div className="glass-panel w-full max-w-2xl rounded-[28px] p-8 shadow-2xl sm:p-10">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="font-editorial text-2xl font-semibold text-[#13294B]">
              Patient Registration
            </h1>
            <p className="mt-1 text-xs text-[#476285]">
              All personal details are encrypted at rest using AES-256-GCM.
            </p>
          </div>
          <Link
            href="/"
            className="text-xs font-semibold text-[#1E4D8B] hover:underline"
          >
            ← Home
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <FormField id="fullName" label="Full Name" error={fieldErrors.fullName}>
            <input
              id="fullName"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className={inputCls}
            />
          </FormField>

          <FormField id="nic" label="Sri Lankan NIC" error={fieldErrors.nic}>
            <input
              id="nic"
              placeholder="e.g. 199512345678 or 951234567V"
              value={form.nic}
              onChange={(e) => setForm({ ...form, nic: e.target.value })}
              className={inputCls}
            />
          </FormField>

          <FormField
            id="dateOfBirth"
            label="Date of Birth"
            error={fieldErrors.dateOfBirth}
          >
            <input
              id="dateOfBirth"
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              className={inputCls}
            />
          </FormField>

          <FormField id="gender" label="Gender" error={fieldErrors.gender}>
            <select
              id="gender"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              className={inputCls}
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </FormField>

          <FormField id="phone" label="Phone (07XXXXXXXX)" error={fieldErrors.phone}>
            <input
              id="phone"
              placeholder="0771234567"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={inputCls}
            />
          </FormField>

          <FormField id="email" label="Email Address" error={fieldErrors.email}>
            <input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputCls}
            />
          </FormField>

          <div className="sm:col-span-2">
            <FormField id="address" label="Address" error={fieldErrors.address}>
              <input
                id="address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className={inputCls}
              />
            </FormField>
          </div>

          <div className="sm:col-span-2">
            <FormField id="password" label="Password" error={fieldErrors.password}>
              <input
                id="password"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="8+ chars with letter, number & symbol"
                className={inputCls}
              />
            </FormField>
          </div>

          {generalError && (
            <p className="sm:col-span-2 rounded-2xl bg-rose-100 p-3 text-xs font-medium text-rose-800">
              {generalError}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="moss-pill sm:col-span-2 rounded-full py-3 text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Register Patient Account ↗"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#476285]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#1E4D8B] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
