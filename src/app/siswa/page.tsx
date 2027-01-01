"use client";



import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";
import ImportSiswaExcel from "@/components/ImportSiswaExcel";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Plus, Search, Trash2, Pencil, Printer, Users } from "lucide-react";

type Major = {
  id: string;
  code: string;
  name: string;
};

type Student = {
  id: string;
  nisn: string;
  nis: string | null;
  full_name: string;
  gender: string | null;
  status: string;
  major_id: string | null;
  md_majors?: { code: string; name: string } | null;
};

export default function SiswaPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [majorFilter, setMajorFilter] = useState("ALL");
  const [classFilter, setClassFilter] = useState("ALL");
  const [rombelOptions, setRombelOptions] = useState<string[]>([]);
  const [studentRombelMap, setStudentRombelMap] = useState<Record<string, string>>({});
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [nisn, setNisn] = useState("");
  const [nis, setNis] = useState("");
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState("P");
  const [majorId, setMajorId] = useState("");
  const [status, setStatus] = useState("AKTIF");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function fetchData() {
    setLoading(true);
    const baseSelect =
      "id, nisn, nis, full_name, gender, status, major_id, md_majors(code, name)";
    const rombelNameSelect =
      "id, nisn, nis, full_name, rombel_name, gender, status, major_id, md_majors(code, name)";
    const legacyRombelSelect =
      "id, nisn, nis, full_name, rombel, gender, status, major_id, md_majors(code, name)";

    let sData: unknown[] | null = null;
    const rombelNameRes = await supabase
      .from("md_students")
      .select(rombelNameSelect)
      .order("full_name", { ascending: true });

    if (!rombelNameRes.error) {
      sData = rombelNameRes.data as unknown[] | null;
    } else {
      const legacyRes = await supabase
        .from("md_students")
        .select(legacyRombelSelect)
        .order("full_name", { ascending: true });
      if (!legacyRes.error) {
        sData = legacyRes.data as unknown[] | null;
      } else {
        const baseRes = await supabase
          .from("md_students")
          .select(baseSelect)
          .order("full_name", { ascending: true });
        sData = baseRes.data as unknown[] | null;
      }
    }

    const { data: mData } = await supabase
      .from("md_majors")
      .select("id, code, name")
      .order("code");

    setStudents((sData as unknown as Student[]) || []);
    supabase
      .from("md_rombels")
      .select("name")
      .order("name")
      .then(({ data }) => {
        if (data) {
          const names = Array.from(
            new Set(data.map((r: { name?: string | null }) => (r.name || "").trim()).filter(Boolean))
          );
          setRombelOptions(
        Array.from(
          new Set(
            ((sData || []) as unknown as Student[])
              .map((r) => String((r as { rombel_name?: string | null }).rombel_name ?? "").trim())
              .filter(Boolean)
          )
        ).sort((a, b) => a.localeCompare(b, "id"))
      );
        }
      })
    setMajors(mData || []);
    if (mData && mData.length > 0 && !majorId) {
      setMajorId(mData[0].id);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, []);

  function resetForm() {
    setEditingId(null);
    setNisn("");
    setNis("");
    setFullName("");
    setGender("P");
    setStatus("AKTIF");
    if (majors.length > 0) setMajorId(majors[0].id);
    setShowForm(false);
  }

  function handleEdit(s: Student) {
    setEditingId(s.id);
    setNisn(s.nisn);
    setNis(s.nis || "");
    setFullName(s.full_name);
    setGender(s.gender || "P");
    setMajorId(s.major_id || "");
    setStatus(s.status || "AKTIF");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const payload = {
      nisn: nisn.trim(),
      nis: nis.trim() || null,
      full_name: fullName.trim(),
      gender,
      major_id: majorId || null,
      status,
    };

    if (editingId) {
      const { error } = await supabase
        .from("md_students")
        .update(payload)
        .eq("id", editingId);

      if (error) {
        setMessage({ type: "err", text: "Gagal memperbarui siswa: " + error.message });
      } else {
        setMessage({ type: "ok", text: "Data siswa berhasil diperbarui!" });
        resetForm();
        await fetchData();
      }
    } else {
      const { error } = await supabase.from("md_students").insert([payload]);

      if (error) {
        setMessage({ type: "err", text: "Gagal menambah siswa: " + error.message });
      } else {
        setMessage({ type: "ok", text: "Siswa baru berhasil ditambahkan!" });
        resetForm();
        await fetchData();
      }
    }
    setSaving(false);
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Hapus data siswa "${name}"?`)) return;
    const { error } = await supabase.from("md_students").delete().eq("id", id);
    if (!error) {
      setMessage({ type: "ok", text: `Data siswa "${name}" berhasil dihapus.` });
      setStudents((prev) => prev.filter((s) => s.id !== id));
    } else {
      setMessage({ type: "err", text: "Gagal menghapus: " + error.message });
    }
  }

  function handlePrintF4() {
    window.print();
  }

  const getRombelName = (s: Student) => {
    const rec = s as {
      rombel_name?: string | null;
      rombel?: string | null;
      class_name?: string | null;
    };
    return String(
      rec.rombel_name ??
        rec.rombel ??
        rec.class_name ??
        studentRombelMap[s.id] ??
        ""
    ).trim();
  };

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (s.full_name || "").toLowerCase().includes(q) ||
      (s.nisn || "").includes(search.trim());
    const matchMajor =
      majorFilter === "ALL" || String(s.major_id ?? "") === majorFilter;
    const matchClass =
      classFilter === "ALL" ||
      getRombelName(s).toUpperCase() === classFilter.toUpperCase();
    return matchSearch && matchMajor && matchClass;
  });

  const today = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <main className="p-6 md:p-10 font-sans print:p-0">
      <div className="mx-auto max-w-6xl space-y-6 print:max-w-none print:space-y-4">
        <div className="hidden print:block text-center border-b-2 border-black pb-3 mb-4">
          <p className="text-xs uppercase tracking-wider font-semibold">
            Yayasan Pendidikan Kesehatan Fania Salsabila
          </p>
          <h1 className="text-xl font-bold uppercase tracking-wide">
            SMKS Kesehatan Fania Salsabila
          </h1>
          <p className="text-xs text-slate-700 mt-0.5">
            Daftar Peserta Didik Aktif — Tahun Ajaran 2026/2027 (Kertas F4)
          </p>
        </div>

        <header className="print:hidden flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              Data Siswa
            </h1>
            <p className="text-sm text-slate-500">
              Kelola data peserta didik lengkap dengan Edit, Delete, dan Cetak F4.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ImportSiswaExcel onSuccess={fetchData} />
          <button
              onClick={handlePrintF4}
              className="inline-flex items-center gap-2 rounded-xl border border-[#cfe0da] bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-100 transition-colors"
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
              Tambah Siswa
            </button>
          </div>
        </header>

        {message && (
          <div
            className={`print:hidden rounded-xl border p-3 text-sm ${
              message.type === "ok"
                ? "border-emerald-200 bg-[#e0f2ee] text-[#0f766e]"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message.text}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="print:hidden rounded-2xl border border-[#cfe0da] bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900">
              {editingId ? "Edit Data Siswa" : "Form Tambah Siswa Baru"}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  NISN *
                </label>
                <input
                  required
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value)}
                  placeholder="Contoh: 0091234567"
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  NIS (Opsional)
                </label>
                <input
                  value={nis}
                  onChange={(e) => setNis(e.target.value)}
                  placeholder="Contoh: 2026001"
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Siti Aisyah"
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Jenis Kelamin
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none bg-white"
                >
                  <option value="P">Perempuan (P)</option>
                  <option value="L">Laki-laki (L)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Jurusan / Konsentrasi
                </label>
                <select
                  value={majorId}
                  onChange={(e) => setMajorId(e.target.value)}
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none bg-white"
                >
                  {majors.length === 0 && (
                    <option value="">(Jalankan SQL Jurusan dulu)</option>
                  )}
                  {majors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.code} — {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none bg-white"
                >
                  <option value="AKTIF">AKTIF</option>
                  <option value="PKL">PKL</option>
                  <option value="LULUS">LULUS</option>
                  <option value="MUTASI">MUTASI</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-[#cfe0da] px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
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
                  : "Simpan Siswa"}
              </button>
            </div>
          </form>
        )}

        <div className="rounded-2xl border border-[#cfe0da] bg-white shadow-sm overflow-hidden print:rounded-none print:border-black print:shadow-none">
          <div className="print:hidden flex items-center justify-between border-b border-slate-300 p-4 gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau NISN..."
                className="w-full rounded-xl border border-[#cfe0da] pl-9 pr-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter Jurusan"
                value={majorFilter}
                onChange={(e) => setMajorFilter(e.target.value)}
                className="rounded-xl border border-[#cfe0da] bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-teal-500 focus:outline-none"
              >
                <option value="ALL">Semua Jurusan</option>
                {majors.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code} — {m.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter Kelas"
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="rounded-xl border border-[#cfe0da] bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-teal-500 focus:outline-none"
              >
                <option value="ALL">Semua Kelas</option>
                {rombelOptions.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
              {(majorFilter !== "ALL" || classFilter !== "ALL" || search.trim() !== "") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setMajorFilter("ALL");
                    setClassFilter("ALL");
                  }}
                  className="rounded-xl border border-[#cfe0da] bg-slate-100 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Reset Filter
                </button>
              )}
            </div>
            <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1.5">
              <Users className="h-4 w-4 text-teal-600" />
              {filtered.length} Siswa
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm print:text-xs">
              <thead className="bg-slate-100 text-xs font-semibold uppercase text-slate-500 border-b border-slate-300 print:bg-slate-100 print:text-black print:border-black">
                <tr>
                  <th className="px-4 py-3 print:border print:border-black print:py-2 w-12 text-center">
                    No
                  </th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">
                    NISN
                  </th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">
                    Nama Lengkap
                  </th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">
                    Kelas
                  </th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2 text-center">
                    L/P
                  </th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">
                    Jurusan
                  </th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2">
                    Status
                  </th>
                  <th className="print:hidden px-4 py-3 text-right border border-slate-300">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300 print:divide-black">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-400 border border-slate-300">
                      Memuat data dari Supabase...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-400 border border-slate-300">
                      Belum ada data siswa. Klik tombol <b>Tambah Siswa</b> untuk memulai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((s, idx) => (
                    <tr key={s.id} className="hover:bg-slate-100/70">
                      <td className="px-4 py-3 text-center text-slate-500 print:border print:border-black print:py-1.5 print:text-black">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 print:border print:border-black print:py-1.5 print:text-black">
                        {s.nisn}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 print:border print:border-black print:py-1.5 print:text-black">
                        {s.full_name}
                      </td>
                      <td className="px-4 py-3 text-slate-600 print:border print:border-black print:py-1.5 print:text-black">
                        {getRombelName(s) || "-"}
                      </td>
                      <td className="px-4 py-3 text-center text-slate-600 print:border print:border-black print:py-1.5 print:text-black">
                        {s.gender ?? "-"}
                      </td>
                      <td className="px-4 py-3 text-slate-600 print:border print:border-black print:py-1.5 print:text-black">
                        {s.md_majors ? (
                          <span className="rounded-lg bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700 print:bg-transparent print:p-0 print:text-black">
                            {s.md_majors.code} — {s.md_majors.name}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-4 py-3 print:border print:border-black print:py-1.5 print:text-black">
                        <span className="rounded-full bg-[#e0f2ee] px-2.5 py-0.5 text-xs font-medium text-[#0f766e] print:bg-transparent print:p-0 print:text-black">
                          {s.status}
                        </span>
                      </td>
                      <td className="print:hidden px-4 py-3 text-right border border-slate-300">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleEdit(s)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-600 transition-colors"
                            title="Edit siswa"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(s.id, s.full_name)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                            title="Hapus siswa"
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

        <div className="hidden print:flex justify-end mt-10 pt-4 text-xs">
          <div className="text-center w-64">
            <p>Jambi, {today}</p>
            <p className="mt-1">Kepala SMKS Kesehatan Fania Salsabila,</p>
            <div className="h-16" />
            <p className="font-bold underline">( ________________________ )</p>
          </div>
        </div>
      </div>
    </main>
  );
}



