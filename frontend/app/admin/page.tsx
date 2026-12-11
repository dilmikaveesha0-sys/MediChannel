"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import StatusBadge from "@/components/StatusBadge";
import { apiFetch, authFetch, publicFetch } from "@/lib/api";
import {
  AuditLogItem,
  AuthUser,
  Specialisation,
  UserItem,
} from "@/lib/types";

interface PagedResponse<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  number: number;
}

export default function AdminPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tab, setTab] = useState<"users" | "audit">("users");
  const [stats, setStats] = useState<Record<string, number>>({});
  const [usersPage, setUsersPage] = useState<PagedResponse<UserItem> | null>(null);
  const [auditPage, setAuditPage] = useState<PagedResponse<AuditLogItem> | null>(null);
  const [specs, setSpecs] = useState<Specialisation[]>([]);
  const [roleFilter, setRoleFilter] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [staffForm, setStaffForm] = useState({
    email: "",
    password: "",
    role: "DOCTOR",
    specialisationId: "",
    slmcNumber: "",
    qualifications: "",
    displayName: "",
    consultationFee: "2500",
    bio: "",
  });

  async function loadUsers(page = 0) {
    const q = new URLSearchParams({ page: String(page), size: "15" });
    if (roleFilter) q.set("role", roleFilter);
    const data = await apiFetch<PagedResponse<UserItem>>(`/admin/users?${q}`);
    setUsersPage(data);
  }

  async function loadAudit(page = 0) {
    const data = await apiFetch<PagedResponse<AuditLogItem>>(
      `/admin/audit-logs?page=${page}&size=20`
    );
    setAuditPage(data);
  }

  async function loadDashboard() {
    const [dash, sp] = await Promise.all([
      apiFetch<Record<string, number>>("/admin/dashboard"),
      publicFetch<Specialisation[]>("/api/specialisations"),
    ]);
    setStats(dash);
    setSpecs(sp);
  }

  useEffect(() => {
    authFetch<AuthUser>("/api/auth/me").then((u) => {
      if (!u.authenticated) {
        router.push("/login");
        return;
      }
      if (u.role !== "ADMIN") {
        router.push("/dashboard");
        return;
      }
      setUser(u);
      loadDashboard();
      loadUsers(0);
      loadAudit(0);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function createStaff(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await apiFetch("/admin/users/staff", {
        method: "POST",
        body: JSON.stringify({
          email: staffForm.email,
          password: staffForm.password,
          role: staffForm.role,
          specialisationId:
            staffForm.role === "DOCTOR"
              ? Number(staffForm.specialisationId)
              : null,
          slmcNumber: staffForm.slmcNumber,
          qualifications: staffForm.qualifications,
          displayName: staffForm.displayName,
          consultationFee: Number(staffForm.consultationFee || 0),
          bio: staffForm.bio,
        }),
      });
      setMessage(`${staffForm.role} account created successfully.`);
      setStaffForm({
        ...staffForm,
        email: "",
        password: "",
        slmcNumber: "",
        qualifications: "",
        displayName: "",
        bio: "",
      });
      loadUsers(0);
      loadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create staff");
    }
  }

  async function toggleStatus(u: UserItem) {
    setError("");
    try {
      const action = u.status === "ACTIVE" ? "deactivate" : "activate";
      await apiFetch(`/admin/users/${u.id}/${action}`, { method: "PUT" });
      loadUsers(usersPage?.number || 0);
      loadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Status update failed");
    }
  }

  async function resetPassword(u: UserItem) {
    const newPassword = prompt(
      `Enter temporary password for ${u.email} (8+ chars, letter, number, symbol):`
    );
    if (!newPassword) return;
    setError("");
    setMessage("");
    try {
      await apiFetch(`/admin/users/${u.id}/reset-password`, {
        method: "PUT",
        body: JSON.stringify({ newPassword }),
      });
      setMessage(`Temporary password set for ${u.email}.`);
      loadUsers(usersPage?.number || 0);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Password reset failed");
    }
  }

  return (
    <div className="min-h-screen bg-[#EEF4FB] text-[#13294B]">
      <Navbar user={user} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-editorial text-3xl font-semibold text-[#13294B]">
              IT Admin Portal
            </h1>
            <p className="text-xs text-[#476285]">
              Manage DOCTOR &amp; MANAGER accounts, system status, and immutable
              audit logs (no medical data visible).
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab("users")}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                tab === "users"
                  ? "bg-[#1E4D8B] text-[#EEF4FB]"
                  : "border border-[#13294B]/20 bg-white/75 text-[#13294B]"
              }`}
            >
              Users &amp; Staff
            </button>
            <button
              type="button"
              onClick={() => setTab("audit")}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                tab === "audit"
                  ? "bg-[#1E4D8B] text-[#EEF4FB]"
                  : "border border-[#13294B]/20 bg-white/75 text-[#13294B]"
              }`}
            >
              Audit Logs
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">Total Users</p>
            <p className="mt-1 text-2xl font-bold">{stats.totalUsers ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">Active Accounts</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {stats.activeUsers ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">Doctors</p>
            <p className="mt-1 text-2xl font-bold text-teal-700">
              {stats.doctors ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">Sessions / Appointments</p>
            <p className="mt-1 text-2xl font-bold text-blue-800">
              {stats.sessions ?? 0} / {stats.appointments ?? 0}
            </p>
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

        {tab === "users" ? (
          <div className="space-y-6">
            {/* Create Staff Form */}
            <form
              onSubmit={createStaff}
              className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-3"
            >
              <h2 className="sm:col-span-3 text-base font-bold text-slate-900">
                Create DOCTOR or MANAGER Account
              </h2>
              <select
                value={staffForm.role}
                onChange={(e) =>
                  setStaffForm({ ...staffForm, role: e.target.value })
                }
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="DOCTOR">DOCTOR</option>
                <option value="MANAGER">MANAGER</option>
              </select>
              <input
                type="email"
                required
                placeholder="Staff Email"
                value={staffForm.email}
                onChange={(e) =>
                  setStaffForm({ ...staffForm, email: e.target.value })
                }
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="password"
                required
                placeholder="Temp Password (8+ chars, symbol)"
                value={staffForm.password}
                onChange={(e) =>
                  setStaffForm({ ...staffForm, password: e.target.value })
                }
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />

              {staffForm.role === "DOCTOR" && (
                <>
                  <input
                    required
                    placeholder="Display Name (e.g. Dr. S. Jaya)"
                    value={staffForm.displayName}
                    onChange={(e) =>
                      setStaffForm({ ...staffForm, displayName: e.target.value })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <select
                    required
                    value={staffForm.specialisationId}
                    onChange={(e) =>
                      setStaffForm({
                        ...staffForm,
                        specialisationId: e.target.value,
                      })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Select Specialisation...</option>
                    {specs.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="SLMC Number"
                    value={staffForm.slmcNumber}
                    onChange={(e) =>
                      setStaffForm({ ...staffForm, slmcNumber: e.target.value })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Qualifications (e.g. MBBS, MD)"
                    value={staffForm.qualifications}
                    onChange={(e) =>
                      setStaffForm({
                        ...staffForm,
                        qualifications: e.target.value,
                      })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    placeholder="Consultation Fee (LKR)"
                    value={staffForm.consultationFee}
                    onChange={(e) =>
                      setStaffForm({
                        ...staffForm,
                        consultationFee: e.target.value,
                      })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </>
              )}

              <button
                type="submit"
                className="sm:col-span-3 rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white"
              >
                Create Staff Account
              </button>
            </form>

            {/* Users Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <h2 className="text-base font-bold text-slate-900">
                  System Users ({usersPage?.totalElements ?? 0})
                </h2>
                <div className="flex gap-2">
                  <select
                    value={roleFilter}
                    onChange={(e) => {
                      setRoleFilter(e.target.value);
                    }}
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                  >
                    <option value="">All Roles</option>
                    <option value="CUSTOMER">CUSTOMER</option>
                    <option value="DOCTOR">DOCTOR</option>
                    <option value="MANAGER">MANAGER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => loadUsers(0)}
                    className="rounded-xl bg-blue-800 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Filter
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">ID</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {usersPage?.content.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3">{u.id}</td>
                        <td className="px-4 py-3 font-medium">{u.email}</td>
                        <td className="px-4 py-3">
                          <StatusBadge value={u.role} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge value={u.status} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            {u.id !== user?.userId && (
                              <button
                                type="button"
                                onClick={() => toggleStatus(u)}
                                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold"
                              >
                                {u.status === "ACTIVE"
                                  ? "Deactivate"
                                  : "Activate"}
                              </button>
                            )}
                            {(u.role === "DOCTOR" || u.role === "MANAGER") && (
                              <button
                                type="button"
                                onClick={() => resetPassword(u)}
                                className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"
                              >
                                Reset Password
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <h2 className="text-base font-bold text-slate-900">
                Immutable Audit Logs ({auditPage?.totalElements ?? 0})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">User ID</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">IP</th>
                    <th className="px-4 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditPage?.content.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {new Date(a.eventTimestamp).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {a.userId ?? "Guest"}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold">
                        {a.action}
                      </td>
                      <td className="px-4 py-3 text-xs">{a.ipAddress}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {a.details}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
