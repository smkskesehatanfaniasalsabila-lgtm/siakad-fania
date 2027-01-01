"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  GraduationCap,
  Building2,
  School,
  ArrowUpRight,
  CalendarDays,
  BookOpen,
  FileSpreadsheet,
  ClipboardCheck,
  RefreshCw,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type StudentRow = {
  gender?: string | null;
  rombel_name?: string | null;
  major_name?: string | null;
  status?: string | null;
};

type DashboardStats = {
  totalStudents: number;
  totalTeachers: number;
  totalDudika: number;
  totalRombel: number;
  maleCount: number;
  femaleCount: number;
  byMajor: { name: string; count: number; color: string }[];
  byLevel: { level: string; count: number }[];
};

const INITIAL_STATS: DashboardStats = {
  totalStudents: 0,
  totalTeachers: 0,
  totalDudika: 0,
  totalRombel: 0,
  maleCount: 0,
  femaleCount: 0,
  byMajor: [],
  byLevel: [
    { level: "Kelas X", count: 0 },
    { level: "Kelas XI", count: 0 },
    { level: "Kelas XII", count: 0 },
  ],
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>(INITIAL_STATS);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [studentsRes, teachersRes, dudikaRes] = await Promise.all([
        supabase.from("md_students").select("gender, rombel_name, major_name, status"),
        supabase.from("md_teachers").select("*", { count: "exact", head: true }),
        supabase.from("md_dudika").select("*", { count: "exact", head: true }),
      ]);

      const students: StudentRow[] = studentsRes.data || [];
      const totalStudents = students.length;
      const totalTeachers = teachersRes.count || 0;
      const totalDudika = dudikaRes.count || 0;

      const rombelSet = new Set<string>();
      let maleCount = 0;
      let femaleCount = 0;

      const majorMap: Record<string, number> = {
        "Teknologi Farmasi": 0,
        "Layanan Kesehatan": 0,
        "Teknik Laboratorium Medik": 0,
        Lainnya: 0,
      };

      const levelMap: Record<string, number> = {
        "Kelas X": 0,
        "Kelas XI": 0,
        "Kelas XII": 0,
      };

      for (const s of students) {
        const g = (s.gender || "").toUpperCase().trim();
        if (g === "L") maleCount++;
        else if (g === "P") femaleCount++;

        const rombel = (s.rombel_name || "").trim();
        if (rombel) {
          rombelSet.add(rombel);
          const rUpper = rombel.toUpperCase();
          if (rUpper.startsWith("XII")) levelMap["Kelas XII"]++;
          else if (rUpper.startsWith("XI")) levelMap["Kelas XI"]++;
          else if (rUpper.startsWith("X")) levelMap["Kelas X"]++;
        }

        let major = (s.major_name || "").trim();
        if (!major && rombel) {
          const rUpper = rombel.toUpperCase();
          if (rUpper.includes("FAR")) major = "Teknologi Farmasi";
          else if (rUpper.includes("KEP")) major = "Layanan Kesehatan";
          else if (rUpper.includes("AK") || rUpper.includes("TLM"))
            major = "Teknik Laboratorium Medik";
        }

        if (major in majorMap) majorMap[major]++;
        else majorMap["Lainnya"]++;
      }

      const byMajor = [
        { name: "Teknologi Farmasi", count: majorMap["Teknologi Farmasi"], color: "bg-[#0f766e]" },
        { name: "Layanan Kesehatan", count: majorMap["Layanan Kesehatan"], color: "bg-teal-500" },
        {
          name: "Teknik Laboratorium Medik",
          count: majorMap["Teknik Laboratorium Medik"],
          color: "bg-cyan-600",
        },
      ];

      if (majorMap["Lainnya"] > 0) {
        byMajor.push({ name: "Lainnya", count: majorMap["Lainnya"], color: "bg-slate-400" });
      }

      setStats({
        totalStudents,
        totalTeachers,
        totalDudika,
        totalRombel: rombelSet.size,
        maleCount,
        femaleCount,
        byMajor,
        byLevel: [
          { level: "Kelas X", count: levelMap["Kelas X"] },
          { level: "Kelas XI", count: levelMap["Kelas XI"] },
          { level: "Kelas XII", count: levelMap["Kelas XII"] },
        ],
      });

      setLastUpdated(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    } catch (err) {
      console.error("Gagal memuat statistik dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const maxLevel = Math.max(...stats.byLevel.map((l) => l.count), 1);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tabular-nums">Dashboard Akademik</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ringkasan real-time SMKS Kesehatan Fania Salsabila Jambi • NPSN: 10506165
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {lastUpdated && (
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Diperbarui pukul {lastUpdated}
            </span>
          )}
          <button
            type="button"
            onClick={fetchDashboardData}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-[#e2e8e5] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Muat Ulang
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#e2e8e5] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Siswa
            </span>
            <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <GraduationCap className="h-5 w-5" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {loading ? "—" : stats.totalStudents.toLocaleString("id-ID")}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            L: {stats.maleCount} • P: {stats.femaleCount}
          </p>
        </div>

        <div className="rounded-xl border border-[#e2e8e5] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Guru &amp; Tendik
            </span>
            <div className="h-9 w-9 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {loading ? "—" : stats.totalTeachers.toLocaleString("id-ID")}
          </p>
          <p className="text-xs text-slate-500 mt-1">PTK aktif terdaftar</p>
        </div>

        <div className="rounded-xl border border-[#e2e8e5] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Rombel Aktif
            </span>
            <div className="h-9 w-9 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center">
              <School className="h-5 w-5" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {loading ? "—" : stats.totalRombel.toLocaleString("id-ID")}
          </p>
          <p className="text-xs text-slate-500 mt-1">Terbagi di kelas X, XI, XII</p>
        </div>

        <div className="rounded-xl border border-[#e2e8e5] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Mitra DUDIKA
            </span>
            <div className="h-9 w-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Building2 className="h-5 w-5" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-3 tabular-nums">
            {loading ? "—" : stats.totalDudika.toLocaleString("id-ID")}
          </p>
          <p className="text-xs text-slate-500 mt-1">Mitra PKL &amp; industri</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-[#e2e8e5] bg-white p-6 shadow-sm space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Distribusi Siswa per Program Keahlian
            </h2>
            <p className="text-xs text-slate-500">
              Dihitung otomatis dari tabel <code className="text-emerald-700">md_students</code>
            </p>
          </div>

          <div className="space-y-4">
            {stats.byMajor.map((m) => {
              const pct =
                stats.totalStudents > 0 ? Math.round((m.count / stats.totalStudents) * 100) : 0;
              return (
                <div key={m.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{m.name}</span>
                    <span className="text-slate-500">
                      <strong className="text-slate-800">{m.count}</strong> siswa ({pct}%)
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${m.color} transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-[#e2e8e5] bg-white p-6 shadow-sm space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Sebaran per Tingkat</h2>
            <p className="text-xs text-slate-500">Jumlah siswa kelas X, XI, dan XII</p>
          </div>

          <div className="flex items-end justify-around h-44 pt-4 gap-4 border-b border-slate-100">
            {stats.byLevel.map((lvl) => {
              const heightPct = Math.round((lvl.count / maxLevel) * 100);
              return (
                <div key={lvl.level} className="flex flex-col items-center gap-2 flex-1 h-full justify-end">
                  <span className="text-xs font-bold text-slate-800">{lvl.count}</span>
                  <div
                    className="w-full max-w-[52px] rounded-t-lg bg-gradient-to-t from-emerald-600 to-teal-400 transition-all duration-500"
                    style={{ height: `${Math.max(heightPct, 4)}%` }}
                  />
                  <span className="text-[11px] font-medium text-slate-500 pb-2">{lvl.level}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#e2e8e5] bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900">Akses Cepat Modul</h2>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            <CalendarDays className="h-3.5 w-3.5" />
            TA 2026/2027 • Genap
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              href: "/siswa",
              title: "Kelola Data Siswa",
              desc: "Tambah, edit, & import Excel",
              icon: FileSpreadsheet,
            },
            {
              href: "/guru",
              title: "Data Guru & Tendik",
              desc: "Manajemen PTK sekolah",
              icon: Users,
            },
            {
              href: "/presensi",
              title: "Presensi & Jurnal",
              desc: "Rekap kehadiran harian",
              icon: ClipboardCheck,
            },
            {
              href: "/rapor",
              title: "E-Rapor & Transkrip",
              desc: "Input nilai & cetak F4",
              icon: BookOpen,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-lg border border-[#e2e8e5] p-4 hover:border-emerald-300 hover:bg-emerald-50/40 transition-all flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="h-8 w-8 rounded-lg bg-slate-100 group-hover:bg-emerald-100 text-slate-600 group-hover:text-emerald-700 flex items-center justify-center transition-colors">
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800 pt-1">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-300 group-hover:text-emerald-600 transition-colors" />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

