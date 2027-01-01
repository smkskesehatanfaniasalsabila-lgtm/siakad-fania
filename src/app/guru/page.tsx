"use client";


import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Plus, Search, Trash2, Pencil, Printer, GraduationCap } from "lucide-react";

type Teacher = {
  id: string;
  nip: string | null;
  nuptk: string | null;
  full_name: string;
  specialty: string | null;
  phone?: string | null;
  status: string;
};

export default function GuruPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // State form guru
  const [fullName, setFullName] = useState("");
  const [nip, setNip] = useState("");
  const [nuptk, setNuptk] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("AKTIF");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function fetchData() {
    setLoading(true);
    const { data, error } = await supabase
      .from("md_teachers")
      .select("id, nip, nuptk, full_name, specialty, phone, status")
      .order("full_name", { ascending: true });

    if (error) {
      setMessage({ type: "err", text: "Gagal memuat data guru: " + error.message });
    } else {
      setTeachers((data as Teacher[]) || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, []);

  function resetForm() {
    setEditingId(null);
    setFullName("");
    setNip("");
    setNuptk("");
    setSpecialty("");
    setPhone("");
    setStatus("AKTIF");
    setShowForm(false);
  }

  function handleEdit(t: Teacher) {
    setEditingId(t.id);
    setFullName(t.full_name);
    setNip(t.nip || "");
    setNuptk(t.nuptk || "");
    setSpecialty(t.specialty || "");
    setPhone(t.phone || "");
    setStatus(t.status || "AKTIF");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const payload = {
      full_name: fullName.trim(),
      nip: nip.trim() || null,
      nuptk: nuptk.trim() || null,
      specialty: specialty.trim() || null,
      phone: phone.trim() || null,
      status,
    };

    if (editingId) {
      const { error } = await supabase
        .from("md_teachers")
        .update(payload)
        .eq("id", editingId);

      if (error) {
        setMessage({ type: "err", text: "Gagal memperbarui guru: " + error.message });
      } else {
        setMessage({ type: "ok", text: "Data guru berhasil diperbarui!" });
        resetForm();
        await fetchData();
      }
    } else {
      const { error } = await supabase.from("md_teachers").insert([payload]);

      if (error) {
        setMessage({ type: "err", text: "Gagal menambah guru: " + error.message });
      } else {
        setMessage({ type: "ok", text: "Guru baru berhasil ditambahkan!" });
        resetForm();
        await fetchData();
      }
    }
    setSaving(false);
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Hapus data guru "${name}"?`)) return;
    const { error } = await supabase.from("md_teachers").delete().eq("id", id);
    if (!error) {
      setMessage({ type: "ok", text: `Data guru "${name}" berhasil dihapus.` });
      setTeachers((prev) => prev.filter((t) => t.id !== id));
    } else {
      setMessage({ type: "err", text: "Gagal menghapus: " + error.message });
    }
  }

  function handlePrintF4() {
    window.print();
  }

  const filtered = teachers.filter(
    (t) =>
      t.full_name.toLowerCase().includes(search.toLowerCase()) ||
      (t.nuptk && t.nuptk.includes(search)) ||
      (t.specialty && t.specialty.toLowerCase().includes(search.toLowerCase())) || (t.phone && t.phone.toLowerCase().includes(search.toLowerCase()))
  );

  const [today, setToday] = useState("");
  useEffect(() => {
    setToday(
      new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  return (
    <main className="p-6 md:p-10 font-sans print:p-0">
      <div className="mx-auto max-w-6xl space-y-6 print:max-w-none print:space-y-4">
        {/* Kop Surat Resmi (Hanya muncul saat Download/Cetak F4) */}
        <div className="hidden print:block text-center border-b-2 border-black pb-3 mb-4">
          <p className="text-xs uppercase tracking-wider font-semibold">
            Yayasan Pendidikan Kesehatan Fania Salsabila
          </p>
          <h1 className="text-xl font-bold uppercase tracking-wide">
            SMKS Kesehatan Fania Salsabila
          </h1>
          <p className="text-[11px] text-slate-800 mt-0.5">
            Jl. Ir. H. Juanda Lrg. Hasanah I, Simpang III Sipin, Kec. Kota Baru, Kota Jambi 36126 | NPSN: 10506165
          </p>
          <p className="text-xs font-semibold mt-1 uppercase">
            Daftar Pendidik & Tenaga Kependidikan — Tahun Ajaran 2026/2027
          </p>
        </div>

        {/* Header Layar */}
        <header className="print:hidden flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              Data Guru & PTK
            </h1>
            <p className="text-sm text-slate-500">
              Kelola data pendidik lengkap dengan Edit, Delete, dan Download PDF F4.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handlePrintF4}
              className="inline-flex items-center gap-2 rounded-xl border border-[#e2e8e5] bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
            >
              <Printer className="h-4 w-4 text-teal-600" />
              Download PDF / Cetak F4
            </button>
            <button
              onClick={() => {
                if (showForm && !editingId) {
                  resetForm();
                } else {
                  setEditingId(null);
                  setShowForm(true);
                }
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-teal-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Tambah Guru
            </button>
          </div>
        </header>

        {/* Notifikasi */}
        {message && (
          <div
            className={`print:hidden rounded-xl border p-3 text-sm ${
              message.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Form Tambah / Edit Guru */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="print:hidden rounded-2xl border border-[#e2e8e5] bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900">
              {editingId ? "Edit Data Guru" : "Form Tambah Guru Baru"}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nama Lengkap & Gelar *
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Arvandi, S.Kep."
                  className="w-full rounded-xl border border-[#e2e8e5] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  NUPTK (Opsional)
                </label>
                <input
                  value={nuptk}
                  onChange={(e) => setNuptk(e.target.value)}
                  placeholder="Contoh: 0547766666110012"
                  className="w-full rounded-xl border border-[#e2e8e5] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  NIP (Opsional)
                </label>
                <input
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  placeholder="Kosongkan jika GTY/PTY"
                  className="w-full rounded-xl border border-[#e2e8e5] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Jabatan / Mapel Utama
                </label>
                <input
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="Contoh: Guru Keperawatan / Matematika"
                  className="w-full rounded-xl border border-[#e2e8e5] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  No. HP / WhatsApp
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full rounded-xl border border-[#e2e8e5] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-xl border border-[#e2e8e5] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none bg-white"
                >
                  <option value="AKTIF">AKTIF</option>
                  <option value="CUTI">CUTI</option>
                  <option value="NONAKTIF">NONAKTIF</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-[#e2e8e5] px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
              >
                {saving
                  ? "Menyimpan..."
                  : editingId
                  ? "Simpan Perubahan"
                  : "Simpan Guru"}
              </button>
            </div>
          </form>
        )}

        {/* Tabel Data Guru */}
        <div className="rounded-2xl border border-[#e2e8e5] bg-white shadow-sm overflow-hidden print:rounded-none print:border-black print:shadow-none">
          <div className="print:hidden flex items-center justify-between border-b border-slate-100 p-4 gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, NUPTK, atau jabatan..."
                className="w-full rounded-xl border border-[#e2e8e5] pl-9 pr-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>
            <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1.5">
              <GraduationCap className="h-4 w-4 text-teal-600" />
              {filtered.length} Guru / PTK
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm print:text-xs">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100 print:bg-slate-100 print:text-black print:border-black">
                <tr>
                  <th className="px-4 py-3 print:border print:border-black print:py-2 w-12 text-center">
                    No
                  </th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">
                    Nama Lengkap
                  </th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">
                    NUPTK / NIP
                  </th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">
                    Jabatan / Mapel
                  </th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">No. HP / WA</th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">
                    Status
                  </th>
                  <th className="print:hidden px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 print:divide-black">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      Memuat data dari Supabase...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      Belum ada data guru. Klik tombol <b>Tambah Guru</b> untuk memulai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((t, idx) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-center text-slate-500 print:border print:border-black print:py-1.5 print:text-black">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 print:border print:border-black print:py-1.5 print:text-black">
                        {t.full_name}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 print:border print:border-black print:py-1.5 print:text-black">
                        {t.nuptk || t.nip || "-"}
                      </td>
                      <td className="px-4 py-3 text-slate-600 print:border print:border-black print:py-1.5 print:text-black">
                        {t.specialty || "-"}
                      </td>
                      <td className="px-4 py-3 print:border print:border-black print:py-2 text-slate-700 whitespace-nowrap">
                        {t.phone ? (
                          <a
                            href={`https://wa.me/${t.phone.replace(/[^0-9]/g, "").replace(/^0/, "62")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 hover:underline font-medium"
                          >
                            {t.phone}
                          </a>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-4 py-3 print:border print:border-black print:py-1.5 print:text-black">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 print:bg-transparent print:p-0 print:text-black">
                          {t.status}
                        </span>
                      </td>
                      <td className="print:hidden px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleEdit(t)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-600 transition-colors"
                            title="Edit guru"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(t.id, t.full_name)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                            title="Hapus guru"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Kolom Tanda Tangan Kepala Sekolah (Hanya muncul saat Download/Cetak F4) */}
        <div className="hidden print:flex justify-end mt-10 pt-4 text-xs">
          <div className="text-center w-64">
            <p>Jambi, {today}</p>
            <p className="mt-1">Kepala SMKS Kesehatan Fania Salsabila,</p>
            <div className="h-16" />
            <p className="font-bold underline">Arvandi, S.Kep.</p>
          </div>
        </div>
      </div>
    </main>
  );
}


