"use client";

import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  CalendarCheck,
  CheckCircle2,
  AlertTriangle,
  Printer,
  UserCheck,
  Thermometer,
  FileText,
  XCircle,
} from "lucide-react";

interface MonthlySummary {
  monthKey: string; // YYYY-MM
  label: string;
  hadir: number;
  sakit: number;
  izin: number;
  alpa: number;
}

interface SemesterOption {
  value: string;
  semester: "GANJIL" | "GENAP";
  year: number;
  label: string;
}

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function buildSemesterOptions(startYear = 2020): SemesterOption[] {
  const currentYear = new Date().getFullYear();
  const options: SemesterOption[] = [];
  for (let y = currentYear; y >= startYear; y--) {
    options.push({
      value: `${y}-GANJIL`,
      semester: "GANJIL",
      year: y,
      label: `Semester Ganjil ${y}`,
    });
    options.push({
      value: `${y}-GENAP`,
      semester: "GENAP",
      year: y,
      label: `Semester Genap ${y}`,
    });
  }
  return options;
}

function getSemesterMonths(semester: "GANJIL" | "GENAP", baseYear: number) {
  if (semester === "GANJIL") {
    return [7, 8, 9, 10, 11, 12].map((m) => ({
      key: `${baseYear}-${String(m).padStart(2, "0")}`,
      label: `${MONTH_NAMES[m - 1]} ${baseYear}`,
    }));
  }
  return [1, 2, 3, 4, 5, 6].map((m) => ({
    key: `${baseYear}-${String(m).padStart(2, "0")}`,
    label: `${MONTH_NAMES[m - 1]} ${baseYear}`,
  }));
}

export default function PortalSiswaPresensiPage() {
  const semesterOptions = useMemo(() => buildSemesterOptions(2020), []);
  const defaultVal = useMemo(() => {
    const now = new Date();
    const sem = now.getMonth() + 1 >= 7 ? "GANJIL" : "GENAP";
    return `${now.getFullYear()}-${sem}`;
  }, []);

  const [selectedSemVal, setSelectedSemVal] = useState<string>(defaultVal);
  const activeOpt =
    semesterOptions.find((o) => o.value === selectedSemVal) || semesterOptions[0];
  const semester = activeOpt.semester;
  const yearNum = activeOpt.year;

  const [studentName, setStudentName] = useState("-");
  const [nis, setNis] = useState("-");
  const [rombelName, setRombelName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [rows, setRows] = useState<MonthlySummary[]>([]);
  const [loading, setLoading] = useState(true);

  // 1. Ambil identitas siswa langsung dari Supabase Auth -> user_profiles -> md_students
  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;
        if (user) {
          const { data: profile } = await supabase
            .from("user_profiles")
            .select("full_name, student_id")
            .eq("id", user.id)
            .maybeSingle();

          if (profile?.full_name) {
            setStudentName(String(profile.full_name).trim());
          }

          if (profile?.student_id) {
            const sid = String(profile.student_id).trim();
            setStudentId(sid);

            const { data: st } = await supabase
              .from("md_students")
              .select("*")
              .eq("id", sid)
              .maybeSingle();

            if (st) {
              setStudentName(
                String(st.full_name || profile.full_name || "-").trim()
              );
              setNis(String(st.nis || st.nisn || st.nipd || "-").trim());
              setRombelName(
                String(st.rombel_name || st.rombel || st.class_name || "").trim()
              );
            }
          }
        }
      } catch {}
      setLoading(false);
    };

    loadProfile();
  }, []);

  // 2. Hitung rekap bulanan per semester langsung dari Supabase student_attendances
  useEffect(() => {
    const loadAttendances = async () => {
      const months = getSemesterMonths(semester, yearNum);
      const monthKeys = months.map((m) => m.key);
      const countsByMonth: Record<
        string,
        { hadir: number; sakit: number; izin: number; alpa: number }
      > = {};
      for (const m of months) {
        countsByMonth[m.key] = { hadir: 0, sakit: 0, izin: 0, alpa: 0 };
      }

      if (studentId) {
        try {
          const { data: rowsDb } = await supabase
            .from("student_attendances")
            .select("month_key, status")
            .eq("student_id", studentId)
            .in("month_key", monthKeys);

          if (rowsDb && rowsDb.length > 0) {
            for (const r of rowsDb) {
              const bucket = countsByMonth[r.month_key];
              if (!bucket) continue;
              if (r.status === "H") bucket.hadir++;
              else if (r.status === "S") bucket.sakit++;
              else if (r.status === "I") bucket.izin++;
              else if (r.status === "A") bucket.alpa++;
            }
          }
        } catch {}
      }

      setRows(
        months.map((m) => ({
          monthKey: m.key,
          label: m.label,
          ...countsByMonth[m.key],
        }))
      );
    };

    loadAttendances();
  }, [semester, yearNum, studentId]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        hadir: acc.hadir + r.hadir,
        sakit: acc.sakit + r.sakit,
        izin: acc.izin + r.izin,
        alpa: acc.alpa + r.alpa,
      }),
      { hadir: 0, sakit: 0, izin: 0, alpa: 0 }
    );
  }, [rows]);

  const totalPertemuan = totals.hadir + totals.sakit + totals.izin + totals.alpa;
  const persentase =
    totalPertemuan > 0 ? Math.round((totals.hadir / totalPertemuan) * 100) : 100;
  const statusAman = persentase >= 80;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-[#cfe0da] p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h1 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <CalendarCheck className="h-5 w-5 text-teal-700" />
              Rekap Presensi &amp; Kehadiran Semester
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Ringkasan resmi kehadiran siswa (hanya lihat / tidak dapat diubah).
            </p>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <select
              value={selectedSemVal}
              onChange={(e) => setSelectedSemVal(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-teal-500 focus:outline-none"
            >
              {semesterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115e59]"
            >
              <Printer className="h-3.5 w-3.5" /> Cetak Rekap
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 rounded-xl bg-slate-50 border border-slate-300 p-3 text-xs">
          <div>
            <div className="text-slate-500">Nama Lengkap</div>
            <div className="font-bold text-slate-800">
              {loading ? "Memuat..." : studentName}
            </div>
          </div>
          <div>
            <div className="text-slate-500">NIS / NIPD</div>
            <div className="font-mono font-bold text-slate-800">
              {loading ? "Memuat..." : nis}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Kelas / Rombel</div>
            <div className="font-bold text-slate-800">
              {loading ? "Memuat..." : rombelName || "-"}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Status Kehadiran</div>
            <div
              className={`inline-flex items-center gap-1 font-bold ${
                statusAman ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              {statusAman ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Memenuhi Syarat Ujian
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" /> Perhatian (&lt; 80%)
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-emerald-300 p-4 shadow-sm flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Total Hadir</div>
            <div className="text-xl font-bold text-emerald-700">{totals.hadir}</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-amber-300 p-4 shadow-sm flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
            <Thermometer className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Total Sakit</div>
            <div className="text-xl font-bold text-amber-700">{totals.sakit}</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-sky-300 p-4 shadow-sm flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Total Izin</div>
            <div className="text-xl font-bold text-sky-700">{totals.izin}</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-rose-300 p-4 shadow-sm flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
            <XCircle className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Total Alpa</div>
            <div className="text-xl font-bold text-rose-700">{totals.alpa}</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#cfe0da] p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-semibold text-slate-700">
            Persentase Kehadiran Semester {semester}
          </span>
          <span className={`font-bold ${statusAman ? "text-emerald-700" : "text-rose-600"}`}>
            {persentase}% ({totals.hadir} dari {totalPertemuan} pertemuan tercatat)
          </span>
        </div>
        <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
          <div
            className={`h-full transition-all ${
              statusAman ? "bg-emerald-600" : "bg-rose-500"
            }`}
            style={{ width: `${persentase}%` }}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#cfe0da] p-4 shadow-sm">
        <h2 className="text-sm font-bold text-slate-800 mb-3">
          Rincian Rekap Bulanan — Semester {semester} ({yearNum})
        </h2>
        <div className="overflow-x-auto rounded-xl border border-slate-400">
          <table className="w-full border-collapse text-xs">
            <thead className="bg-slate-100 text-slate-800">
              <tr>
                <th className="px-3 py-2.5 text-center w-12">No.</th>
                <th className="px-3 py-2.5 text-left">Bulan</th>
                <th className="px-3 py-2.5 text-center w-20 text-emerald-800">Hadir</th>
                <th className="px-3 py-2.5 text-center w-20 text-amber-800">Sakit</th>
                <th className="px-3 py-2.5 text-center w-20 text-sky-800">Izin</th>
                <th className="px-3 py-2.5 text-center w-20 text-rose-800">Alpa</th>
                <th className="px-3 py-2.5 text-center w-28">Total Tercatat</th>
                <th className="px-3 py-2.5 text-center w-28">% Kehadiran</th>
                <th className="px-3 py-2.5 text-center w-36">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                    Memuat rekap presensi...
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => {
                  const total = r.hadir + r.sakit + r.izin + r.alpa;
                  const pct = total > 0 ? Math.round((r.hadir / total) * 100) : null;
                  const ok = pct === null || pct >= 80;
                  return (
                    <tr key={r.monthKey}>
                      <td className="px-3 py-2 text-center text-slate-600">{idx + 1}</td>
                      <td className="px-3 py-2 font-semibold text-slate-800">{r.label}</td>
                      <td className="px-3 py-2 text-center font-bold text-emerald-700">{r.hadir}</td>
                      <td className="px-3 py-2 text-center font-bold text-amber-700">{r.sakit}</td>
                      <td className="px-3 py-2 text-center font-bold text-sky-700">{r.izin}</td>
                      <td className="px-3 py-2 text-center font-bold text-rose-700">{r.alpa}</td>
                      <td className="px-3 py-2 text-center font-semibold text-slate-700">{total}</td>
                      <td className="px-3 py-2 text-center font-bold">
                        {pct === null ? "-" : `${pct}%`}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {pct === null ? (
                          <span className="text-slate-400">Belum ada data</span>
                        ) : ok ? (
                          <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Memenuhi Syarat
                          </span>
                        ) : (
                          <span className="inline-block rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                            Perhatian
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-bold text-slate-800">
                <td colSpan={2} className="px-3 py-2.5 text-right">
                  TOTAL SEMESTER {semester}
                </td>
                <td className="px-3 py-2.5 text-center text-emerald-800">{totals.hadir}</td>
                <td className="px-3 py-2.5 text-center text-amber-800">{totals.sakit}</td>
                <td className="px-3 py-2.5 text-center text-sky-800">{totals.izin}</td>
                <td className="px-3 py-2.5 text-center text-rose-800">{totals.alpa}</td>
                <td className="px-3 py-2.5 text-center">{totalPertemuan}</td>
                <td className="px-3 py-2.5 text-center">{persentase}%</td>
                <td className="px-3 py-2.5 text-center">
                  {statusAman ? "Aman / Memenuhi" : "Perhatian (<80%)"}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
