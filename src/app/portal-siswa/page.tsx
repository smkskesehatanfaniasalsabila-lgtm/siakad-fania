"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Award, CreditCard, LayoutDashboard, Printer, ShieldCheck, User } from "lucide-react";
import { supabase } from "@/lib/supabase";
import PrintHeaderF4 from "@/components/PrintHeaderF4";

function formatRp(n: number) {
  return "Rp " + Number(n || 0).toLocaleString("id-ID");
}

export default function DashboardSiswaPage() {
  const [userName, setUserName] = useState("Peserta Didik");
  const [tahunAjaran, setTahunAjaran] = useState("2026/2027");
  const [semester, setSemester] = useState("Genap");
  const [avgNilai, setAvgNilai] = useState("0.0");
  const [mapelCount, setMapelCount] = useState(0);
  const [tunggakan, setTunggakan] = useState(0);
  const [terbayar, setTerbayar] = useState(0);

  useEffect(() => {
    const load = async () => {
      const { data: cfg } = await supabase.from("app_settings").select("*").eq("id", 1).single();
      if (cfg) {
        setTahunAjaran(cfg.tahun_ajaran || "2026/2027");
        setSemester(cfg.semester || "Genap");
      }
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      if (!user) return;

      const { data: profile } = await supabase
        .from("user_profiles")
        .select("full_name, student_id")
        .eq("id", user.id)
        .single();

      const fullName = (profile?.full_name || "").trim();
      const targetId = profile?.student_id || user.id;
      if (fullName) setUserName(fullName);

      const invQuery = profile?.student_id
        ? supabase.from("tr_invoices").select("amount, paid_amount").eq("student_id", profile.student_id)
        : fullName
        ? supabase.from("tr_invoices").select("amount, paid_amount").or(`student_id.eq.${user.id},student_name.ilike.%${fullName}%`)
        : supabase.from("tr_invoices").select("amount, paid_amount").eq("student_id", user.id);

      const [invRes, grRes] = await Promise.all([
        invQuery,
        supabase.from("tr_grades").select("tugas, uts, uas").eq("student_id", targetId),
      ]);

      const invs = invRes.data || [];
      const totalTag = invs.reduce((s, i) => s + Number(i.amount || 0), 0);
      const totalBayar = invs.reduce((s, i) => s + Number(i.paid_amount || 0), 0);
      setTerbayar(totalBayar);
      setTunggakan(Math.max(0, totalTag - totalBayar));

      const grs = grRes.data || [];
      setMapelCount(grs.length);
      if (grs.length > 0) {
        const avg =
          grs.reduce((s, g) => s + Math.round(Number(g.tugas) * 0.3 + Number(g.uts) * 0.3 + Number(g.uas) * 0.4), 0) /
          grs.length;
        setAvgNilai(avg.toFixed(1));
      }
    };
    load();
  }, []);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <PrintHeaderF4 title="RINGKASAN DASHBOARD SISWA" subtitle={`${userName} • TA ${tahunAjaran} • Semester ${semester}`} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <LayoutDashboard className="h-6 w-6 text-emerald-600" />
            Dashboard Siswa
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Selamat datang, <b className="text-slate-700">{userName}</b> &bull; TA {tahunAjaran} Semester {semester}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700"
        >
          <Printer className="h-3.5 w-3.5" />
          Download PDF / Cetak F4
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Rata-rata Nilai</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{avgNilai}</p>
          <p className="text-[11px] text-emerald-600 mt-1">Dari {mapelCount} mata pelajaran</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Sisa Tunggakan</p>
          <p className={`text-2xl font-bold mt-1 ${tunggakan > 0 ? "text-rose-600" : "text-emerald-700"}`}>
            {formatRp(tunggakan)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">{tunggakan > 0 ? "Ada tagihan aktif" : "Lunas semua"}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Total Terbayar</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{formatRp(terbayar)}</p>
          <p className="text-[11px] text-slate-500 mt-1">Tercatat di sistem</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Status Akademik</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 flex items-center gap-1.5">
            Aktif <ShieldCheck className="h-5 w-5 text-emerald-600" />
          </p>
          <p className="text-[11px] text-slate-500 mt-1">TA {tahunAjaran}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 print:hidden">
        <Link href="/portal-siswa/nilai" className="bg-white rounded-xl border border-slate-200 p-4 hover:border-emerald-400 transition-colors">
          <Award className="h-5 w-5 text-emerald-600 mb-2" />
          <div className="text-sm font-bold text-slate-900">Nilai E-Rapor (KHS)</div>
          <p className="text-xs text-slate-500 mt-0.5">Lihat &amp; download transkrip nilai semester.</p>
        </Link>
        <Link href="/portal-siswa/keuangan" className="bg-white rounded-xl border border-slate-200 p-4 hover:border-emerald-400 transition-colors">
          <CreditCard className="h-5 w-5 text-emerald-600 mb-2" />
          <div className="text-sm font-bold text-slate-900">Keuangan &amp; Tunggakan</div>
          <p className="text-xs text-slate-500 mt-0.5">Cek tagihan SPP, cicilan, dan status lunas.</p>
        </Link>
        <Link href="/portal-siswa/biodata" className="bg-white rounded-xl border border-slate-200 p-4 hover:border-emerald-400 transition-colors">
          <User className="h-5 w-5 text-emerald-600 mb-2" />
          <div className="text-sm font-bold text-slate-900">Biodata &amp; Profil</div>
          <p className="text-xs text-slate-500 mt-0.5">Lihat &amp; cetak kartu identitas siswa.</p>
        </Link>
      </div>
    </div>
  );
}
