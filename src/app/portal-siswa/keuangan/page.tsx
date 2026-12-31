"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CreditCard, Printer } from "lucide-react";
import { supabase } from "@/lib/supabase";
import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";

type InvoiceRow = {
  id: string;
  title: string;
  category: string;
  amount: number;
  paid_amount: number;
  status: string;
};

function formatRp(n: number) {
  return "Rp " + Number(n || 0).toLocaleString("id-ID");
}

export default function KeuanganSiswaPage() {
  const [userName, setUserName] = useState("Peserta Didik");
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      if (user) {
        const { data: profile } = await supabase
          .from("user_profiles")
          .select("full_name, student_id")
          .eq("id", user.id)
          .single();

        const fullName = (profile?.full_name || "").trim();
        if (fullName) setUserName(fullName);

        const query = profile?.student_id
          ? supabase
              .from("tr_invoices")
              .select("*")
              .eq("student_id", profile.student_id)
              .order("created_at", { ascending: false })
          : fullName
          ? supabase
              .from("tr_invoices")
              .select("*")
              .or(`student_id.eq.${user.id},student_name.ilike.%${fullName}%`)
              .order("created_at", { ascending: false })
          : supabase
              .from("tr_invoices")
              .select("*")
              .eq("student_id", user.id)
              .order("created_at", { ascending: false });

        const { data } = await query;
        setInvoices(data || []);
      }
      setLoading(false);
    };
    load();
  }, []);

  const totalTunggakan = invoices.reduce((s, inv) => s + Math.max(0, Number(inv.amount) - Number(inv.paid_amount)), 0);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <PrintHeaderF4 title="REKAP PEMBAYARAN & TUNGGAKAN SPP" subtitle={`Peserta Didik: ${userName}`} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="h-6 w-6 text-emerald-600" />
            Keuangan &amp; Tunggakan
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Total sisa tunggakan:{" "}
            <b className={totalTunggakan > 0 ? "text-rose-600" : "text-emerald-700"}>{formatRp(totalTunggakan)}</b>
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white"
        >
          <Printer className="h-3.5 w-3.5" />
          Download PDF / Cetak F4
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto print:border-0">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-600">
              <th className="py-3 px-4">Keterangan Tagihan</th>
              <th className="py-3 px-4">Kategori</th>
              <th className="py-3 px-4 text-right">Nominal</th>
              <th className="py-3 px-4 text-right">Sudah Dibayar</th>
              <th className="py-3 px-4 text-right">Sisa</th>
              <th className="py-3 px-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="py-10 text-center text-slate-400">Memuat data keuangan...</td></tr>
            ) : invoices.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                    <CheckCircle2 className="h-4 w-4" /> Tidak ada tagihan atau tunggakan saat ini.
                  </span>
                </td>
              </tr>
            ) : (
              invoices.map((inv) => {
                const sisa = Math.max(0, Number(inv.amount) - Number(inv.paid_amount));
                return (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{inv.title}</td>
                    <td className="py-2.5 px-4 text-slate-600">{inv.category}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{formatRp(inv.amount)}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-emerald-700">{formatRp(inv.paid_amount)}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-rose-600">{formatRp(sisa)}</td>
                    <td className="py-2.5 px-4 text-center">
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
