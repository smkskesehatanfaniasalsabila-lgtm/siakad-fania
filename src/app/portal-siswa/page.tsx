"use client";

import { useEffect, useState } from "react";
import { BookOpen, CheckCircle2, LogOut, User, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type InvoiceRow = {
  id: string;
  title: string;
  category: string;
  amount: number;
  paid_amount: number;
  status: string;
  due_date: string | null;
};

type GradeRow = {
  subject_code: string;
  tugas: number;
  uts: number;
  uas: number;
};

function formatRp(n: number) {
  return "Rp " + Number(n || 0).toLocaleString("id-ID");
}

export default function PortalSiswaPage() {
  const router = useRouter();
  const [userName, setUserName] = useState("Peserta Didik");
  const [userEmail, setUserEmail] = useState("");
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [grades, setGrades] = useState<GradeRow[]>([]);
  const [subjectNames, setSubjectNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      if (user) {
        setUserEmail(user.email || "");
        const { data: profile } = await supabase
          .from("user_profiles")
          .select("full_name")
          .eq("id", user.id)
          .single();
        if (profile?.full_name) setUserName(profile.full_name);

        const [invRes, grRes, subRes] = await Promise.all([
          supabase.from("tr_invoices").select("*").eq("student_id", user.id).order("created_at", { ascending: false }),
          supabase.from("tr_grades").select("subject_code, tugas, uts, uas").eq("student_id", user.id),
          supabase.from("md_subjects").select("code, name"),
        ]);

        setInvoices(invRes.data || []);
        setGrades(grRes.data || []);

        const map: Record<string, string> = {};
        (subRes.data || []).forEach((s) => {
          map[s.code] = s.name;
        });
        setSubjectNames(map);
      }
      setLoading(false);
    };
    loadData();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem("siakad_user");
    router.push("/login");
  };

  const totalTunggakan = invoices.reduce(
    (sum, inv) => sum + Math.max(0, Number(inv.amount || 0) - Number(inv.paid_amount || 0)),
    0
  );

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">{userName}</h1>
            <p className="text-xs text-slate-500">{userEmail || "Portal Akademik Siswa"}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          Keluar
        </button>
      </div>

      {/* Ringkasan Tunggakan */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Wallet className="h-4 w-4 text-emerald-600" />
            Status Pembayaran &amp; Tunggakan
          </h2>
          <span
            className={`text-xs font-bold px-3 py-1 rounded-full ${
              totalTunggakan > 0
                ? "bg-rose-50 text-rose-700"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {totalTunggakan > 0 ? `Sisa Tunggakan: ${formatRp(totalTunggakan)}` : "Lunas Semua"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-600">
                <th className="py-2.5 px-3">Tagihan</th>
                <th className="py-2.5 px-3">Kategori</th>
                <th className="py-2.5 px-3 text-right">Nominal</th>
                <th className="py-2.5 px-3 text-right">Terbayar</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    Memuat data tagihan...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                      <CheckCircle2 className="h-4 w-4" />
                      Tidak ada tagihan atau tunggakan saat ini.
                    </span>
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{inv.title}</td>
                    <td className="py-2.5 px-3 text-slate-600">{inv.category}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{formatRp(inv.amount)}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-700">{formatRp(inv.paid_amount)}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          inv.status === "LUNAS"
                            ? "bg-emerald-50 text-emerald-700"
                            : inv.status === "CICIL"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Nilai E-Rapor Pribadi */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-emerald-600" />
          Nilai E-Rapor Saya
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-600">
                <th className="py-2.5 px-3">Kode</th>
                <th className="py-2.5 px-3">Mata Pelajaran</th>
                <th className="py-2.5 px-3 text-center">Tugas</th>
                <th className="py-2.5 px-3 text-center">UTS</th>
                <th className="py-2.5 px-3 text-center">UAS</th>
                <th className="py-2.5 px-3 text-center">Nilai Akhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    Memuat nilai E-Rapor...
                  </td>
                </tr>
              ) : grades.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    Belum ada nilai yang diinput oleh guru.
                  </td>
                </tr>
              ) : (
                grades.map((g) => {
                  const akhir = Math.round(Number(g.tugas) * 0.3 + Number(g.uts) * 0.3 + Number(g.uas) * 0.4);
                  return (
                    <tr key={g.subject_code}>
                      <td className="py-2.5 px-3 font-mono font-semibold text-emerald-700">{g.subject_code}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">
                        {subjectNames[g.subject_code] || g.subject_code}
                      </td>
                      <td className="py-2.5 px-3 text-center">{g.tugas}</td>
                      <td className="py-2.5 px-3 text-center">{g.uts}</td>
                      <td className="py-2.5 px-3 text-center">{g.uas}</td>
                      <td className="py-2.5 px-3 text-center font-bold text-slate-900">{akhir}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
