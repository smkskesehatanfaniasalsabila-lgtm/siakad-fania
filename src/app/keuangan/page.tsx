"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Plus, Printer, RefreshCw, Trash2, Wallet } from "lucide-react";
import { supabase } from "@/lib/supabase";
import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";

type InvoiceRow = {
  id: string;
  student_id: string;
  student_name: string;
  rombel_name: string;
  title: string;
  category: string;
  amount: number;
  paid_amount: number;
  status: "BELUM LUNAS" | "CICIL" | "LUNAS";
  due_date: string | null;
};

type StudentRow = {
  id: string;
  full_name?: string | null;
  name?: string | null;
  nama_lengkap?: string | null;
  rombel_name?: string | null;
  rombel?: string | null;
  class_name?: string | null;
};

function formatRp(n: number) {
  return "Rp " + Number(n || 0).toLocaleString("id-ID");
}

function getStudentName(s: StudentRow) {
  return (s.full_name || s.name || s.nama_lengkap || "-").trim();
}

function getStudentRombel(s: StudentRow) {
  return (s.rombel_name || s.rombel || s.class_name || "-").trim();
}

export default function KeuanganPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [studentId, setStudentId] = useState("");
  const [title, setTitle] = useState("SPP Bulan Januari 2027");
  const [category, setCategory] = useState("SPP");
  const [amount, setAmount] = useState(250000);
  const [paidAmount, setPaidAmount] = useState(0);
  const [dueDate, setDueDate] = useState("2027-01-31");
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    const [invRes, sRes] = await Promise.all([
      supabase.from("tr_invoices").select("*").order("created_at", { ascending: false }),
      supabase.from("md_students").select("*"),
    ]);
    setInvoices(invRes.data || []);
    const sList = sRes.data || [];
    setStudents(sList);
    if (sList.length > 0 && !studentId) {
      setStudentId(String(sList[0].id));
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const st = students.find((s) => String(s.id) === studentId);
    if (!st) return;
    setSaving(true);
    const amt = Number(amount) || 0;
    const paid = Number(paidAmount) || 0;
    const status = paid >= amt && amt > 0 ? "LUNAS" : paid > 0 ? "CICIL" : "BELUM LUNAS";

    const { error } = await supabase.from("tr_invoices").insert({
      student_id: String(st.id),
      student_name: getStudentName(st),
      rombel_name: getStudentRombel(st),
      title: title.trim(),
      category,
      amount: amt,
      paid_amount: paid,
      status,
      due_date: dueDate || null,
    });

    setSaving(false);
    if (!error) {
      setShowForm(false);
      setPaidAmount(0);
      fetchAll();
    } else {
      alert("Gagal menyimpan tagihan: " + error.message);
    }
  };

  const handleMarkPaid = async (row: InvoiceRow) => {
    const { error } = await supabase
      .from("tr_invoices")
      .update({
        paid_amount: row.amount,
        status: "LUNAS",
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id);
    if (!error) fetchAll();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus tagihan ini?")) return;
    const { error } = await supabase.from("tr_invoices").delete().eq("id", id);
    if (!error) fetchAll();
  };

  const totalTagihan = invoices.reduce((a, b) => a + Number(b.amount || 0), 0);
  const totalTerbayar = invoices.reduce((a, b) => a + Number(b.paid_amount || 0), 0);
  const totalTunggakan = Math.max(0, totalTagihan - totalTerbayar);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      <PrintHeaderF4
        title="REKAPITULASI KEUANGAN & TUNGGAKAN SISWA"
        subtitle="SMKS Kesehatan Fania Salsabila • Tahun Ajaran 2026/2027"
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2 tabular-nums">
            <Wallet className="h-6 w-6 text-emerald-600" />
            Keuangan &amp; Tunggakan Pembayaran
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola tagihan SPP, Praktik, PKL, dan pantau tunggakan siswa secara real-time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8e5] bg-white hover:bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-600 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-3.5 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Tagihan
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak F4
          </button>
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 print:hidden">
        <div className="bg-white rounded-xl border border-[#e2e8e5] p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Total Tagihan</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{formatRp(totalTagihan)}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#e2e8e5] p-4">
          <p className="text-[11px] font-semibold text-emerald-600 uppercase">Total Terbayar</p>
          <p className="text-xl font-bold text-emerald-700 mt-1">{formatRp(totalTerbayar)}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#e2e8e5] p-4">
          <p className="text-[11px] font-semibold text-rose-600 uppercase">Total Tunggakan</p>
          <p className="text-xl font-bold text-rose-600 mt-1">{formatRp(totalTunggakan)}</p>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-xl border border-[#e2e8e5] p-4 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end print:hidden"
        >
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Siswa</label>
            <select
              required
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8e5] px-2.5 py-2 text-xs bg-white"
            >
              {students.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {getStudentName(s)} ({getStudentRombel(s)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Kategori</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8e5] px-2.5 py-2 text-xs bg-white"
            >
              <option value="SPP">SPP</option>
              <option value="Praktik">Praktik / Lab</option>
              <option value="PKL">PKL / DUDIKA</option>
              <option value="Daftar Ulang">Daftar Ulang</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Keterangan Tagihan</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8e5] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jatuh Tempo</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8e5] px-2.5 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Nominal Tagihan (Rp)</label>
            <input
              type="number"
              min={0}
              required
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full rounded-lg border border-[#e2e8e5] px-3 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sudah Dibayar (Rp)</label>
            <input
              type="number"
              min={0}
              value={paidAmount}
              onChange={(e) => setPaidAmount(Number(e.target.value))}
              className="w-full rounded-lg border border-[#e2e8e5] px-3 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-[#0f766e] hover:bg-[#115e59] disabled:opacity-60 text-white text-xs font-semibold py-2"
            >
              {saving ? "Menyimpan..." : "Simpan Tagihan"}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-[#e2e8e5] overflow-x-auto print:border-0 print:rounded-none">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-[#e2e8e5] text-[11px] font-semibold uppercase tracking-wider text-slate-600 print:bg-slate-100">
              <th className="py-3 px-4 w-10 text-center border-r border-[#e2e8e5] print:border">No</th>
              <th className="py-3 px-4 border-r border-[#e2e8e5] print:border">Siswa</th>
              <th className="py-3 px-4 border-r border-[#e2e8e5] print:border">Rombel</th>
              <th className="py-3 px-4 border-r border-[#e2e8e5] print:border">Tagihan</th>
              <th className="py-3 px-4 text-right border-r border-[#e2e8e5] print:border">Nominal</th>
              <th className="py-3 px-4 text-right border-r border-[#e2e8e5] print:border">Sisa Tunggakan</th>
              <th className="py-3 px-4 text-center border-r border-[#e2e8e5] print:border">Status</th>
              <th className="py-3 px-4 text-center print:hidden">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-400">
                  Memuat data keuangan dari Supabase...
                </td>
              </tr>
            ) : invoices.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-400">
                  Belum ada tagihan. Klik <b>Tambah Tagihan</b> untuk mulai mencatat SPP / pembayaran siswa.
                </td>
              </tr>
            ) : (
              invoices.map((row, idx) => {
                const sisa = Math.max(0, Number(row.amount) - Number(row.paid_amount));
                return (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 text-center text-slate-500 border-r border-slate-100 print:border">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900 border-r border-slate-100 print:border">
                      {row.student_name}
                    </td>
                    <td className="py-2.5 px-4 border-r border-slate-100 print:border">
                      {row.rombel_name || "-"}
                    </td>
                    <td className="py-2.5 px-4 border-r border-slate-100 print:border">
                      <span className="font-medium text-slate-900">{row.title}</span>
                      <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {row.category}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono border-r border-slate-100 print:border">
                      {formatRp(row.amount)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-rose-600 border-r border-slate-100 print:border print:text-slate-900">
                      {formatRp(sisa)}
                    </td>
                    <td className="py-2.5 px-4 text-center border-r border-slate-100 print:border">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold print:bg-transparent print:text-slate-900 print:p-0 ${
                          row.status === "LUNAS"
                            ? "bg-emerald-50 text-emerald-700"
                            : row.status === "CICIL"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center print:hidden">
                      <div className="inline-flex items-center gap-1">
                        {row.status !== "LUNAS" && (
                          <button
                            type="button"
                            onClick={() => handleMarkPaid(row)}
                            title="Tandai Lunas"
                            className="p-1.5 rounded-md text-emerald-600 hover:bg-emerald-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(row.id)}
                          title="Hapus"
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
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
