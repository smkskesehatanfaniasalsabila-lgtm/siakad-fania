"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarCheck, Printer } from "lucide-react";
import { supabase } from "@/lib/supabase";
import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";

type AttendanceRow = {
  id?: string | number;
  student_id?: string | null;
  nisn?: string | null;
  rombel_name?: string | null;
  subject_code?: string | null;
  academic_year?: string | null;
  semester?: string | null;
  attendance_date?: string | null;
  status: "H" | "S" | "I" | "A" | string;
  updated_at?: string | null;
  student_email?: string | null;
  student_name?: string | null;
};

function normalizeStatus(raw: unknown): "H" | "S" | "I" | "A" {
  const s = String(raw ?? "").trim().toUpperCase();
  if (s === "S" || s === "SAKIT") return "S";
  if (s === "I" || s === "IZIN") return "I";
  if (s === "A" || s === "ALPA" || s === "ALPHA") return "A";
  return "H";
}

function statusBadge(status: "H" | "S" | "I" | "A") {
  switch (status) {
    case "H":
      return { label: "✓ Hadir", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    case "S":
      return { label: "S Sakit", cls: "bg-amber-50 text-amber-800 border-amber-200" };
    case "I":
      return { label: "I Izin", cls: "bg-sky-50 text-sky-700 border-sky-200" };
    case "A":
      return { label: "A Alpa", cls: "bg-rose-50 text-rose-700 border-rose-200" };
  }
}

export default function PortalSiswaPresensiPage() {
  const [userName, setUserName] = useState("Peserta Didik");
  const [nisn, setNisn] = useState("-");
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;
        if (!user) {
          setLoading(false);
          return;
        }

        const { data: profile } = await supabase
          .from("user_profiles")
          .select("full_name, email")
          .eq("id", user.id)
          .maybeSingle();

        const email = String(
          (profile as { email?: string | null } | null)?.email ?? user.email ?? ""
        )
          .trim()
          .toLowerCase();
        const fullName = String(
          (profile as { full_name?: string | null } | null)?.full_name ?? ""
        ).trim();
        if (fullName) setUserName(fullName);

        const queries = [
          supabase.from("attendance_records").select("*").eq("student_id", user.id),
        ];
        if (email) {
          queries.push(
            supabase.from("attendance_records").select("*").eq("student_email", email)
          );
        }
        if (fullName) {
          queries.push(
            supabase.from("attendance_records").select("*").eq("student_name", fullName)
          );
        }

        const results = await Promise.all(queries);
        let merged: AttendanceRow[] = [];
        let firstErr: { message?: string } | null = null;
        for (const res of results) {
          if (!res.error && Array.isArray(res.data)) {
            merged = merged.concat(res.data as AttendanceRow[]);
          } else if (res.error && !firstErr) {
            firstErr = res.error;
          }
        }

        if (merged.length === 0 && firstErr) {
          setErrorMsg("Gagal memuat attendance_records: " + (firstErr.message || "unknown error"));
          setRows([]);
        } else {
          const dedup = new Map<string, AttendanceRow>();
          for (const r of merged) {
            const key = [
              String(r.attendance_date ?? "").trim(),
              String(r.subject_code ?? "").trim().toLowerCase(),
              String(r.rombel_name ?? "").trim().toLowerCase(),
              String(r.student_name ?? "").trim().toLowerCase(),
            ].join("|||");
            const prev = dedup.get(key);
            const prevTs = Date.parse(String(prev?.updated_at ?? 0)) || 0;
            const nextTs = Date.parse(String(r?.updated_at ?? 0)) || 0;
            if (!prev || nextTs >= prevTs) {
              dedup.set(key, { ...r, status: normalizeStatus(r.status) });
            }
          }
          const sorted = Array.from(dedup.values()).sort((a, b) =>
            String(b.attendance_date ?? "").localeCompare(String(a.attendance_date ?? ""))
          );
          setRows(sorted);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setErrorMsg("Gagal memuat rekap presensi: " + msg);
        setRows([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const periodLabel = (r: AttendanceRow) => {
    const ta = String(r.academic_year ?? "").trim();
    const sem = String(r.semester ?? "").trim();
    if (ta && sem) return `${ta} — ${sem}`;
    return ta || sem || "Periode Umum";
  };

  const periodOptions = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => set.add(periodLabel(r)));
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
  }, [rows]);

  const inferSemesterFromDate = (row: AttendanceRow) => {
    const sem = String(row.semester ?? "").trim().toLowerCase();
    if (sem.includes("ganjil") || sem === "1") return "GANJIL";
    if (sem.includes("genap") || sem === "2") return "GENAP";
    const dt = new Date(String(row.attendance_date ?? row.updated_at ?? ""));
    if (!Number.isNaN(dt.getTime())) {
      return dt.getMonth() + 1 >= 7 ? "GANJIL" : "GENAP";
    }
    return "GANJIL";
  };
  const visibleRows = useMemo(() => {
    if (selectedPeriod === "ALL") return rows;
    return rows.filter((r) => periodLabel(r) === selectedPeriod);
  }, [rows, selectedPeriod]);

  const summary = useMemo(() => {
    let hadir = 0;
    let sakit = 0;
    let izin = 0;
    let alpa = 0;
    for (const r of visibleRows) {
      const st = normalizeStatus(r.status);
      if (st === "H") hadir++;
      else if (st === "S") sakit++;
      else if (st === "I") izin++;
      else alpa++;
    }
    const total = visibleRows.length;
    const pct = total > 0 ? (((hadir + izin * 0.5) / total) * 100).toFixed(1) : "0.0";
    return { total, hadir, sakit, izin, alpa, pct };
  }, [visibleRows]);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <PrintHeaderF4
        title="REKAP KEHADIRAN PESERTA DIDIK"
        subtitle={`Nama: ${userName} | NISN: ${nisn}`}
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CalendarCheck className="h-6 w-6 text-teal-600" />
            Rekap Presensi & Kehadiran
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Rekap kehadiran pribadi per akun (2020–2027) berdasarkan ceklis jurnal guru.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 hover:bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white"
        >
          <Printer className="h-3.5 w-3.5" />
          Download PDF / Cetak F4
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 print:hidden">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Hadir (✓)</div>
          <div className="mt-1 text-2xl font-bold text-emerald-900">{summary.hadir}</div>
          <div className="text-[11px] text-emerald-700/80 mt-0.5">
            {summary.total > 0 ? `${Math.round((summary.hadir / summary.total) * 100)}% dari sesi` : "0% dari sesi"}
          </div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">Sakit (S)</div>
          <div className="mt-1 text-2xl font-bold text-amber-950">{summary.sakit}</div>
          <div className="text-[11px] text-amber-800/80 mt-0.5">Keterangan sakit</div>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-sky-700">Izin (I)</div>
          <div className="mt-1 text-2xl font-bold text-sky-900">{summary.izin}</div>
          <div className="text-[11px] text-sky-700/80 mt-0.5">Izin resmi</div>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-rose-700">Alpa (A)</div>
          <div className="mt-1 text-2xl font-bold text-rose-900">{summary.alpa}</div>
          <div className="text-[11px] text-rose-700/80 mt-0.5">
            Tanpa keterangan · Efektif {summary.pct}%
          </div>
        </div>
      </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
          <div className="text-[11px] uppercase text-emerald-700">Hadir (✓)</div>
          <div className="text-xl font-bold text-emerald-800 mt-1">{summary.hadir}</div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
          <div className="text-[11px] uppercase text-amber-800">Sakit (S)</div>
          <div className="text-xl font-bold text-amber-900 mt-1">{summary.sakit}</div>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3.5">
          <div className="text-[11px] uppercase text-sky-700">Izin (I)</div>
          <div className="text-xl font-bold text-sky-800 mt-1">{summary.izin}</div>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5">
          <div className="text-[11px] uppercase text-rose-700">Alpa (A) / % Hadir</div>
          <div className="text-xl font-bold text-rose-800 mt-1">
            {summary.alpa} <span className="text-xs font-semibold text-slate-700">({summary.pct}%)</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto print:border-0">
        <div className="p-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">Periode:</span>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="ALL">Semua Periode (2020–2027)</option>
              {periodOptions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          {errorMsg && <span className="text-xs text-amber-700">{errorMsg}</span>}
        </div>

        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-600">
              <th className="py-3 px-4 border-r border-slate-100">Tanggal</th>
              <th className="py-3 px-4 border-r border-slate-100">Periode</th>
              <th className="py-3 px-4 border-r border-slate-100">Rombel</th>
              <th className="py-3 px-4 border-r border-slate-100">Mapel</th>
              <th className="py-3 px-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400">
                  Memuat rekap kehadiran...
                </td>
              </tr>
            ) : visibleRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400">
                  Belum ada catatan kehadiran untuk akun ini.
                </td>
              </tr>
            ) : (
              visibleRows.map((r, idx) => {
                const st = normalizeStatus(r.status);
                const badge = statusBadge(st);
                return (
                  <tr key={String(r.id ?? `${r.attendance_date}-${r.subject_code}-${idx}`)} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono text-slate-700 border-r border-slate-100">
                      {r.attendance_date || "-"}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 border-r border-slate-100">
                      {periodLabel(r)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 border-r border-slate-100">
                      {r.rombel_name || "-"}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900 border-r border-slate-100">
                      {r.subject_code || "-"}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <PrintSignatureF4 />
    </div>
  );
}
