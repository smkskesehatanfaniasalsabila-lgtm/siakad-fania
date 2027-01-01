"use client";


import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Plus, Search, Trash2, Pencil, Printer, BriefcaseMedical } from "lucide-react";

type Dudika = {
  id: string;
  name: string;
  field: string | null;
  address: string | null;
  mou_number: string | null;
  contact_person: string | null;
  phone: string | null;
  status: string;
};

export default function PklPage() {
  const [items, setItems] = useState<Dudika[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [today, setToday] = useState("");

  // State form DUDIKA
  const [name, setName] = useState("");
  const [field, setField] = useState("");
  const [address, setAddress] = useState("");
  const [mouNumber, setMouNumber] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("AKTIF");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setToday(
      new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    const { data, error } = await supabase
      .from("md_dudika")
      .select("id, name, field, address, mou_number, contact_person, phone, status")
      .order("name", { ascending: true });

    if (error) {
      setMessage({ type: "err", text: "Gagal memuat data DUDIKA: " + error.message });
    } else {
      setItems((data as Dudika[]) || []);
    }
    setLoading(false);
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setField("");
    setAddress("");
    setMouNumber("");
    setContactPerson("");
    setPhone("");
    setStatus("AKTIF");
    setShowForm(false);
  }

  function handleEdit(item: Dudika) {
    setEditingId(item.id);
    setName(item.name);
    setField(item.field || "");
    setAddress(item.address || "");
    setMouNumber(item.mou_number || "");
    setContactPerson(item.contact_person || "");
    setPhone(item.phone || "");
    setStatus(item.status || "AKTIF");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const payload = {
      name: name.trim(),
      field: field.trim() || null,
      address: address.trim() || null,
      mou_number: mouNumber.trim() || null,
      contact_person: contactPerson.trim() || null,
      phone: phone.trim() || null,
      status,
    };

    if (editingId) {
      const { error } = await supabase
        .from("md_dudika")
        .update(payload)
        .eq("id", editingId);

      if (error) {
        setMessage({ type: "err", text: "Gagal memperbarui DUDIKA: " + error.message });
      } else {
        setMessage({ type: "ok", text: "Data mitra DUDIKA berhasil diperbarui!" });
        resetForm();
        await fetchData();
      }
    } else {
      const { error } = await supabase.from("md_dudika").insert([payload]);

      if (error) {
        setMessage({ type: "err", text: "Gagal menambah DUDIKA: " + error.message });
      } else {
        setMessage({ type: "ok", text: "Mitra DUDIKA baru berhasil ditambahkan!" });
        resetForm();
        await fetchData();
      }
    }
    setSaving(false);
  }

  async function handleDelete(id: string, itemName: string) {
    if (!confirm(`Hapus mitra DUDIKA "${itemName}"?`)) return;
    const { error } = await supabase.from("md_dudika").delete().eq("id", id);
    if (!error) {
      setMessage({ type: "ok", text: `Mitra "${itemName}" berhasil dihapus.` });
      setItems((prev) => prev.filter((i) => i.id !== id));
    } else {
      setMessage({ type: "err", text: "Gagal menghapus: " + error.message });
    }
  }

  const filtered = items.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      (i.field && i.field.toLowerCase().includes(search.toLowerCase())) ||
      (i.mou_number && i.mou_number.toLowerCase().includes(search.toLowerCase()))
  );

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
            Daftar Mitra Dunia Usaha / Industri (PKL / DUDIKA) — Tahun Ajaran 2026/2027
          </p>
        </div>

        {/* Header Layar */}
        <header className="print:hidden flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              PKL / DUDIKA
            </h1>
            <p className="text-sm text-slate-500">
              Kelola mitra industri & MoU PKL lengkap dengan Edit, Delete, dan Download PDF F4.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => window.print()}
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
              Tambah DUDIKA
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

        {/* Form Tambah / Edit DUDIKA */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="print:hidden rounded-2xl border border-[#e2e8e5] bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900">
              {editingId ? "Edit Mitra DUDIKA" : "Form Tambah Mitra DUDIKA Baru"}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nama Instansi / DUDIKA *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: RSUD Abdul Manap Kota Jambi"
                  className="w-full rounded-xl border border-[#e2e8e5] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Bidang Usaha
                </label>
                <input
                  value={field}
                  onChange={(e) => setField(e.target.value)}
                  placeholder="Contoh: Jasa Kesehatan / Ind. Farmasi"
                  className="w-full rounded-xl border border-[#e2e8e5] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nomor MoU (Opsional)
                </label>
                <input
                  value={mouNumber}
                  onChange={(e) => setMouNumber(e.target.value)}
                  placeholder="Contoh: 355/SMK-FS/Kes-Um/V/2024"
                  className="w-full rounded-xl border border-[#e2e8e5] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Alamat Lengkap
                </label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Contoh: Mayang Mangurai, Kec. Alam Barajo, Kota Jambi"
                  className="w-full rounded-xl border border-[#e2e8e5] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  No. Telepon / HP
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Contoh: 085210342103"
                  className="w-full rounded-xl border border-[#e2e8e5] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Contact Person / Jabatan
                </label>
                <input
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="Contoh: Ka Bidang Keperawatan"
                  className="w-full rounded-xl border border-[#e2e8e5] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Status Kerjasama
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-xl border border-[#e2e8e5] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none bg-white"
                >
                  <option value="AKTIF">AKTIF</option>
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
                  : "Simpan DUDIKA"}
              </button>
            </div>
          </form>
        )}

        {/* Tabel Data DUDIKA */}
        <div className="rounded-2xl border border-[#e2e8e5] bg-white shadow-sm overflow-hidden print:rounded-none print:border-black print:shadow-none">
          <div className="print:hidden flex items-center justify-between border-b border-slate-100 p-4 gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama instansi, bidang, atau No. MoU..."
                className="w-full rounded-xl border border-[#e2e8e5] pl-9 pr-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>
            <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1.5">
              <BriefcaseMedical className="h-4 w-4 text-teal-600" />
              {filtered.length} Mitra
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
                    Nama Mitra / DUDIKA
                  </th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">
                    Bidang Usaha
                  </th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">
                    No. MoU
                  </th>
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
                      Belum ada data mitra DUDIKA. Klik tombol <b>Tambah DUDIKA</b> untuk memulai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-center text-slate-500 print:border print:border-black print:py-1.5 print:text-black">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 print:border print:border-black print:py-1.5 print:text-black">
                        <div className="font-medium text-slate-900">{item.name}</div>
                        {item.address && (
                          <div className="text-xs text-slate-500 print:text-black">
                            {item.address}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 print:border print:border-black print:py-1.5 print:text-black">
                        {item.field || "-"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 print:border print:border-black print:py-1.5 print:text-black">
                        {item.mou_number || "-"}
                      </td>
                      <td className="px-4 py-3 print:border print:border-black print:py-1.5 print:text-black">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 print:bg-transparent print:p-0 print:text-black">
                          {item.status}
                        </span>
                      </td>
                      <td className="print:hidden px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleEdit(item)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-600 transition-colors"
                            title="Edit DUDIKA"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id, item.name)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                            title="Hapus DUDIKA"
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

