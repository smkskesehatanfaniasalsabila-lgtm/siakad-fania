"use client";

import { useEffect, useState } from "react";
import StudentLinkCombobox from "@/components/StudentLinkCombobox";
import { CheckCircle2, Clock, Link2, RefreshCw, Shield, Trash2, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import ResetPasswordModal from "@/components/ResetPasswordModal";

type UserProfile = {
  id: string;
  email: string;
  full_name: string | null;
  role: "admin" | "guru" | "siswa";
  is_approved: boolean;
  student_id: string | null;
  teacher_id: string | null;
};

type StudentOption = {
  id: string;
  name: string;
  rombel: string;
};

const PROTECTED_ADMIN_EMAIL = "smkskesehatanfaniasalsabila@gmail.com";
export default function PenggunaPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  // SEARCH-FILTER-STATE
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "guru" | "siswa">("all");
  const [onlyDuplicates, setOnlyDuplicates] = useState(false);
  const [msg, setMsg] = useState("");

  const fetchAll = async () => {
    setLoading(true);
    const [uRes, sRes, tRes] = await Promise.all([
      supabase
        .from("user_profiles")
        .select("id, email, full_name, role, is_approved, student_id, teacher_id")
        .order("is_approved", { ascending: true })
        .order("email", { ascending: true }),
      supabase.from("md_students").select("*"),
      supabase.from("md_teachers").select("id, full_name, specialty").order("full_name", { ascending: true }),
    ]);

    setUsers((uRes.data || []) as UserProfile[]);

    const sList: StudentOption[] = (sRes.data || [])
      .map((s: Record<string, unknown>) => ({
        id: String(s.id),
        name: String(s.full_name || s.name || s.nama_lengkap || "-").trim(),
        rombel: String(s.rombel_name || s.rombel || s.class_name || "-").trim(),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    setStudents(sList);
    setTeachers(tRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  // DUPLICATE-STUDENT-ID-SET
  const duplicateStudentIds = (() => {
    const counts = new Map<string, number>();
    for (const row of users) {
      const sid = String(row.student_id || "").trim();
      if (!sid) continue;
      counts.set(sid, (counts.get(sid) || 0) + 1);
    }
    const dupes = new Set<string>();
    for (const [sid, count] of counts.entries()) {
      if (count > 1) dupes.add(sid);
    }
    return dupes;
  })();

  // FILTERED-USERS-COMPUTE
  const studentMap = new Map(students.map((st) => [String(st.id), st]));
  const filteredUsers = users.filter((row) => {
    if (roleFilter !== "all" && row.role !== roleFilter) return false;
    if (onlyDuplicates) {
      const sid = String(row.student_id || "").trim();
      if (!sid || !duplicateStudentIds.has(sid)) return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const linked = row.student_id ? studentMap.get(String(row.student_id)) : null;
    const hay = [
      row.full_name || "",
      row.email || "",
      row.role || "",
      linked?.name || "",
      linked?.rombel || "",
    ]
      .join(" ")
      .toLowerCase();
    return q.split(/\s+/).filter(Boolean).every((t) => hay.includes(t));
  });

  const handleLinkStudent = async (userId: string, studentId: string) => {
    // GUARD-DUPLICATE-STUDENT-LINK
    if (studentId) {
      const duplicateOwner = users.find(
        (u) => u.id !== userId && String(u.student_id || "") === String(studentId)
      );
      if (duplicateOwner) {
        const ok = window.confirm(
          `Data siswa ini sudah tertaut ke akun "${duplicateOwner.full_name || duplicateOwner.email}". Tetap pindahkan/tautkan juga ke akun ini?`
        );
        if (!ok) return;
      }
    }
    const { error } = await supabase
      .from("user_profiles")
      .update(
        studentId && studentMap.get(String(studentId))?.name
          ? { student_id: studentId, full_name: studentMap.get(String(studentId))!.name }
          : { student_id: studentId || null }
      )
      .eq("id", userId);
    if (!error) {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, student_id: studentId || null } : u))
      );
      setMsg("Tautan data siswa berhasil diperbarui.");
      setTimeout(() => setMsg(""), 2500);
    }
  };

  const handleLinkTeacher = async (userId: string, teacherId: string) => {
    if (teacherId) {
      const duplicateOwner = users.find(
        (u) => u.id !== userId && String(u.teacher_id || "") === String(teacherId)
      );
      if (duplicateOwner) {
        const ok = window.confirm(
          `Data guru ini sudah tertaut ke akun "${duplicateOwner.full_name || duplicateOwner.email}". Tetap pindahkan/tautkan juga ke akun ini?`
        );
        if (!ok) return;
      }
    }
    const { error } = await supabase
      .from("user_profiles")
      .update({ teacher_id: teacherId || null })
      .eq("id", userId);
    if (!error) {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, teacher_id: teacherId || null } : u))
      );
      setMsg("Tautan data guru berhasil diperbarui.");
    }
  };


  const handleApprove = async (u: UserProfile) => {
    const { error } = await supabase
      .from("user_profiles")
      .update({ is_approved: true })
      .eq("id", u.id);
    if (!error) {
      setMsg(`Akun ${u.email} berhasil dikonfirmasi.`);
      fetchAll();
      setTimeout(() => setMsg(""), 3000);
    }
  };

  const handleChangeRole = async (id: string, newRole: "admin" | "guru" | "siswa") => {
    const { error } = await supabase.from("user_profiles").update({ role: newRole }).eq("id", id);
    if (!error) {
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role: newRole } : u)));
    }
  };

  const handleDelete = async (id: string, uEmail: string) => {
    if (!confirm(`Hapus profil akun ${uEmail}?`)) return;
    const { error } = await supabase.from("user_profiles").delete().eq("id", id);
    if (!error) fetchAll();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2 tabular-nums">
            <Users className="h-6 w-6 text-emerald-600" />
            Manajemen &amp; Konfirmasi Akun
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tautkan akun siswa ke data <b>md_students</b> agar tagihan &amp; nilai tidak pernah tertukar meski nama sama.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#cfe0da] bg-white hover:bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Muat Ulang
        </button>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-lg bg-[#e0f2ee] border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {msg}
        </div>
      )}

      <div className="bg-white rounded-xl border border-[#cfe0da] overflow-x-auto">
        {/* SEARCH-FILTER-TOOLBAR */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#cfe0da] bg-[#f6fbf9] p-3">
            <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[260px]">
              <div className="relative flex-1 min-w-[220px]">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama akun, email, atau siswa tertaut..."
                  className="w-full rounded-lg border border-[#cfe0da] bg-white px-3 py-1.5 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    title="Bersihkan pencarian"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    ×
                  </button>
                ) : null}
              </div>
              <select
                value={roleFilter}
                onChange={(e) =>
                  setRoleFilter(e.target.value as "all" | "admin" | "guru" | "siswa")
                }
                className="rounded-lg border border-[#cfe0da] bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#0f766e] focus:outline-none"
              >
                <option value="all">Semua Role</option>
                <option value="siswa">SISWA</option>
                <option value="guru">GURU</option>
                <option value="admin">ADMIN</option>
              </select>
              <button
                type="button"
                onClick={() => setOnlyDuplicates((prev) => !prev)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  onlyDuplicates
                    ? "border-amber-400 bg-amber-100 text-amber-900"
                    : "border-[#cfe0da] bg-white text-slate-700 hover:bg-[#eaf2ef]"
                }`}
              >
                Duplikat ({duplicateStudentIds.size})
              </button>
            </div>
            <div className="text-[11px] text-slate-500">
              Menampilkan <span className="font-semibold text-slate-800">{filteredUsers.length}</span> dari{" "}
              <span className="font-semibold text-slate-800">{users.length}</span> akun
            </div>
          </div>
          <table  className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-[#cfe0da] text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              <th className="py-3 px-4 border-r border-slate-100">Nama Akun</th>
              <th className="py-3 px-4 border-r border-slate-100">Email Login</th>
              <th className="py-3 px-4 border-r border-slate-100">Role</th>
              <th className="py-3 px-4 border-r border-slate-100">Tautkan Data Siswa / Guru (ID Unik)</th>
              <th className="py-3 px-4 text-center border-r border-slate-100">Status</th>
              <th className="py-3 px-4 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="py-10 text-center text-slate-400">Memuat daftar akun...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={6} className="py-10 text-center text-slate-400">Belum ada akun terdaftar.</td></tr>
            ) : (
              filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-semibold text-slate-900 border-r border-slate-100">
                    {u.full_name || "-"}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-700 border-r border-slate-100">{u.email}</td>
                  <td className="py-2 px-4 border-r border-slate-100">
                    <div className="inline-flex items-center gap-1.5">
                      <Shield className="h-3.5 w-3.5 text-emerald-600" />
                      <select
                        value={u.role}
                        onChange={(e) => handleChangeRole(u.id, e.target.value as "admin" | "guru" | "siswa")}
                        className="rounded-md border border-[#cfe0da] px-2 py-1 text-[11px] font-semibold bg-white"
                      >
                        <option value="admin">ADMIN</option>
                        <option value="guru">GURU</option>
                        <option value="siswa">SISWA</option>
                      </select>
                    </div>
                  </td>
                  <td className="py-2 px-4 border-r border-slate-100">
                    {u.role === "siswa" ? (
                      <div className="inline-flex items-center gap-1.5 w-full">
                        <Link2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StudentLinkCombobox
                            students={students}
                            value={u.student_id || ""}
                            accountNameHint={u.full_name || ""}
                            onChange={(studentId) => handleLinkStudent(u.id, studentId)}
                          />
                          {/* DUPLICATE-STUDENT-BADGE */}
                          {u.student_id && duplicateStudentIds.has(String(u.student_id)) && (
                            <span
                              title="ID siswa ini tertaut ke lebih dari satu akun"
                              className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800"
                            >
                              Duplikat
                            </span>
                          )}
                        </div>
                      </div>
                    ) : u.role === "guru" ? (
                      <div className="inline-flex items-center gap-1.5 w-full">
                        <Link2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <select
                          value={u.teacher_id || ""}
                          onChange={(e) => handleLinkTeacher(u.id, e.target.value)}
                          className="w-full max-w-[260px] rounded-md border border-[#cfe0da] bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
                        >
                          <option value="">-- Pilih Guru (ID Unik) --</option>
                          {teachers.map((t: any) => (
                            <option key={t.id} value={t.id}>
                              {t.full_name} {t.specialty ? `(${t.specialty})` : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-center border-r border-slate-100">
                    {u.is_approved ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#e0f2ee] text-[#0f766e]">
                        <CheckCircle2 className="h-3 w-3" /> Aktif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700">
                        <Clock className="h-3 w-3" /> Menunggu
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-4 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      {!u.is_approved && (
                        <button
                          type="button"
                          onClick={() => handleApprove(u)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#0f766e] hover:bg-[#115e59] text-white px-2.5 py-1 text-[11px] font-semibold"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Setujui
                        </button>
                      )}
                      <div className="inline-flex items-center justify-center gap-1.5">
  <ResetPasswordModal
    userId={u.id}
    email={u.email}
    studentName={u.full_name || u.email || "Akun"}
  />
  <button
                        type="button"
                        onClick={() => handleDelete(u.id, u.email)}
                        title="Hapus"
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
</div>
                    </div>
                  </td>
                </tr>
              ))
            )}
          {/* EMPTY-FILTERED-USERS */}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    Tidak ada akun yang cocok dengan filter saat ini.{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setRoleFilter("all");
                        setOnlyDuplicates(false);
                      }}
                      className="ml-1 font-semibold text-[#0f766e] underline hover:text-[#0d5f58]"
                    >
                      Reset filter
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
        </table>
      </div>
    </div>
  );
}

