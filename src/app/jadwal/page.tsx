"use client";


import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Plus, Search, Trash2, Pencil, Printer, CalendarClock } from "lucide-react";

type Schedule = {
  id: string;
  day_name: string;
  block_session: string;
  rombel_name: string;
  subject_name: string;
  teacher_name: string | null;
  room_name: string | null;
  status: string;
};

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const ROMBELS = [
  "X AK", "X FAR-A", "X FAR-B", "X FAR-C", "X KEP-A", "X KEP-B", "X KEP-C",
  "XI AK", "XI FAR-A", "XI FAR-B", "XI KEP-A", "XI KEP-B",
  "XII AK", "XII FAR-A", "XII FAR-B", "XII KEP-A",
];

export default function JadwalPage() {
  const [isSiswa, setIsSiswa] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("siakad_user");
      if (raw) {
        const parsed = JSON.parse(raw);
        const roleUpper = String(parsed?.role || "").toUpperCase();
        setIsAdmin(roleUpper === "ADMIN");
      }
      if (raw && String(JSON.parse(raw)?.role).toUpperCase() === "SISWA") {
        setIsSiswa(true);
      }
    } catch {}
  }, []);
  const [items, setItems] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterDay, setFilterDay] = useState("ALL");
  const [filterRombel, setFilterRombel] = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [today, setToday] = useState("");

  // State form jadwal
  const [dayName, setDayName] = useState("Senin");
  const [blockSession, setBlockSession] = useState("07.15 - 09.30 (Blok 1)");
  const [rombelName, setRombelName] = useState("X FAR-A");
  const [subjectName, setSubjectName] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [roomName, setRoomName] = useState("");
  const [status, setStatus] = useState("AKTIF");
  const [saving, setSaving] = useState(false);
  const [subjectOptions, setSubjectOptions] = useState<string[]>([]);
  const [teacherOptions, setTeacherOptions] = useState<string[]>([]);
  const [rombelOptions, setRombelOptions] = useState<string[]>([]);
  const [roomOptions, setRoomOptions] = useState<string[]>([
    "Ruang Kelas",
    "Lab Komputer",
    "Lab Farmasi / Apotik Simulasi",
    "Lab Keperawatan",
    "Lab Analis / TLM",
    "Lab IPA",
    "Aula Sekolah",
    "Perpustakaan",
  ]);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    const loadMasters = async () => {
      const [subRes, tchRes, romRes] = await Promise.all([
        supabase.from("md_subjects").select("*").limit(500),
        supabase.from("md_teachers").select("*").order("full_name", { ascending: true }).limit(500),
        supabase.from("md_rombels").select("name").order("name", { ascending: true }),
      ]);

      if (subRes.data && subRes.data.length > 0) {
        const sNames = Array.from(
          new Set(
            subRes.data
              .map((s: any) => String(s.name || s.subject_name || s.nama_mapel || "").trim())
              .filter(Boolean)
          )
        ).sort((a, b) => a.localeCompare(b, "id"));
        setSubjectOptions(sNames);
      }

      if (tchRes.data && tchRes.data.length > 0) {
        const tNames = Array.from(
          new Set(
            tchRes.data
              .map((t: any) => String(t.full_name || t.name || "").trim())
              .filter(Boolean)
          )
        ).sort((a, b) => a.localeCompare(b, "id"));
        setTeacherOptions(tNames);
      }

      if (romRes.data && romRes.data.length > 0) {
        const rNames = Array.from(
          new Set(
            romRes.data
              .map((r: any) => String(r.name || r.rombel_name || "").trim())
              .filter(Boolean)
          )
        ).sort((a, b) => a.localeCompare(b, "id"));
        setRombelOptions(rNames);
        setRoomOptions((prev) =>
          Array.from(new Set([...rNames, ...prev]))
        );
      }
    };
    loadMasters();
  }, []);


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
      .from("md_schedules")
      .select("id, day_name, block_session, rombel_name, subject_name, teacher_name, room_name, status")
      .order("day_name", { ascending: true })
      .order("block_session", { ascending: true });

    if (error) {
      setMessage({ type: "err", text: "Gagal memuat jadwal: " + error.message });
    } else {
      setItems((data as Schedule[]) || []);
    }
    setLoading(false);
  }

  function resetForm() {
    setEditingId(null);
    setDayName("Senin");
    setBlockSession("07.15 - 09.30 (Blok 1)");
    setRombelName("X FAR-A");
    setSubjectName("");
    setTeacherName("");
    setRoomName("");
    setStatus("AKTIF");
    setShowForm(false);
  }

  function handleEdit(item: Schedule) {
    setEditingId(item.id);
    setDayName(item.day_name);
    setBlockSession(item.block_session);
    setRombelName(item.rombel_name);
    setSubjectName(item.subject_name);
    setTeacherName(item.teacher_name || "");
    setRoomName(item.room_name || "");
    setStatus(item.status || "AKTIF");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const payload = {
      day_name: dayName,
      block_session: blockSession.trim(),
      rombel_name: rombelName,
      subject_name: subjectName.trim(),
      teacher_name: teacherName.trim() || null,
      room_name: roomName.trim() || null,
      status,
    };

    if (editingId) {
      const { error } = await supabase
        .from("md_schedules")
        .update(payload)
        .eq("id", editingId);

      if (error) {
        setMessage({ type: "err", text: "Gagal memperbarui jadwal: " + error.message });
      } else {
        setMessage({ type: "ok", text: "Jadwal blok berhasil diperbarui!" });
        resetForm();
        await fetchData();
      }
    } else {
      const { error } = await supabase.from("md_schedules").insert([payload]);

      if (error) {
        setMessage({ type: "err", text: "Gagal menambah jadwal: " + error.message });
      } else {
        setMessage({ type: "ok", text: "Jadwal blok baru berhasil ditambahkan!" });
        resetForm();
        await fetchData();
      }
    }
    setSaving(false);
  }

  async function handleDelete(id: string, subject: string, rombel: string) {
    if (!confirm(`Hapus jadwal "${subject}" untuk kelas ${rombel}?`)) return;
    const { error } = await supabase.from("md_schedules").delete().eq("id", id);
    if (!error) {
      setMessage({ type: "ok", text: `Jadwal "${subject}" berhasil dihapus.` });
      setItems((prev) => prev.filter((i) => i.id !== id));
    } else {
      setMessage({ type: "err", text: "Gagal menghapus: " + error.message });
    }
  }

  const uniqueRombels = Array.from(new Set(items.map((i) => i.rombel_name).filter(Boolean))).sort();
  const filtered = items.filter((i) => {
    const matchDay = filterDay === "ALL" || i.day_name === filterDay;
    const matchRombel = filterRombel === "ALL" || i.rombel_name === filterRombel;
    if (!matchDay || !matchRombel) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      i.subject_name.toLowerCase().includes(q) ||
      i.rombel_name.toLowerCase().includes(q) ||
      i.day_name.toLowerCase().includes(q) ||
      (i.teacher_name && i.teacher_name.toLowerCase().includes(q))
    );
  });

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
            Jadwal Pelajaran Sistem Blok — Tahun Ajaran 2026/2027
          </p>
        </div>

        {/* Header Layar */}
        <header className="print:hidden flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              Jadwal Blok
            </h1>
            <p className="text-sm text-slate-500">
              Daftar jadwal pembelajaran sistem blok TA 2026/2027 Semester Ganjil.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#cfe0da] bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
            >
              <Printer className="h-4 w-4 text-teal-600" />
              Download PDF / Cetak F4
            </button>
            {isAdmin && (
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
              Tambah Jadwal
            </button>
            )}
          </div>
        </header>

        {/* Notifikasi */}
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

        {/* Form Tambah / Edit Jadwal */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="print:hidden rounded-2xl border border-[#cfe0da] bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900">
              {editingId ? "Edit Jadwal Blok" : "Form Tambah Jadwal Blok Baru"}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Hari *
                </label>
                <select
                  value={dayName}
                  onChange={(e) => setDayName(e.target.value)}
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none bg-white"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Sesi / Jam Blok *
                </label>
                <input
                  required
                  value={blockSession}
                  onChange={(e) => setBlockSession(e.target.value)}
                  placeholder="Contoh: 07.15 - 09.30 (Blok 1)"
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Rombel / Kelas *
                </label>
                <select
                  value={rombelName}
                  onChange={(e) => setRombelName(e.target.value)}
                  className="w-full rounded-xl border border-[#cfe0da] px-3 py-2 text-sm focus:border-teal-500 focus:outline-none bg-white"
                >
                  {ROMBELS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Mata Pelajaran *
                </label>
                <select
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                >
                  <option value="">-- Pilih Mata Pelajaran --</option>
                  {subjectOptions.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Guru Pengampu
                </label>
                <select
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                >
                  <option value="">-- Pilih Guru Pengampu --</option>
                  {teacherOptions.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Ruangan / Lab
                </label>
                <select
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                >
                  <option value="">-- Pilih Ruangan / Lab --</option>
                  {roomOptions.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-[#cfe0da] px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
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
                  : "Simpan Jadwal"}
              </button>
            </div>
          </form>
        )}

        {/* Tabel Data Jadwal */}
        <div className="rounded-2xl border border-[#cfe0da] bg-white shadow-sm overflow-hidden print:rounded-none print:border-black print:shadow-none">
          <div className="print:hidden flex items-center justify-between border-b border-slate-100 p-4 gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari hari, kelas, mapel, atau guru..."
                className="w-full rounded-xl border border-[#cfe0da] pl-9 pr-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterDay}
                onChange={(e) => setFilterDay(e.target.value)}
                className="rounded-xl border border-[#cfe0da] bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-teal-500 focus:outline-none"
              >
                <option value="ALL">Semua Hari</option>
                <option value="Senin">Senin</option>
                <option value="Selasa">Selasa</option>
                <option value="Rabu">Rabu</option>
                <option value="Kamis">Kamis</option>
                <option value="Jumat">Jumat</option>
                <option value="Sabtu">Sabtu</option>
              </select>
              <select
                value={filterRombel}
                onChange={(e) => setFilterRombel(e.target.value)}
                className="rounded-xl border border-[#cfe0da] bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-teal-500 focus:outline-none"
              >
                <option value="ALL">Semua Kelas</option>
                {uniqueRombels.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1.5">
              <CalendarClock className="h-4 w-4 text-teal-600" />
              {filtered.length} Jadwal
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-400 text-left text-sm print:text-xs">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100 print:bg-slate-100 print:text-black print:border-black">
                <tr>
                  <th className="px-4 py-3 print:border print:border-black print:py-2 w-12 text-center border border-slate-400">No</th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2 border border-slate-400">Hari & Sesi</th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2 border border-slate-400">Kelas</th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2 border border-slate-400">Mata Pelajaran</th>
                  <th className="px-4 py-3 print:border print:border-black print:py-2 border border-slate-400">Guru / Ruang</th>
                  {isAdmin && <th className="print:hidden px-4 py-3 text-center border border-slate-400">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 print:divide-black">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400 border border-slate-300">
                      Memuat data dari Supabase...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400 border border-slate-300">
                      Belum ada jadwal blok. Klik tombol <b>Tambah Jadwal</b> untuk memulai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item, idx) => (
                    <tr key={item.id} className="transition-colors hover:bg-teal-50/40">
                      <td className="px-4 py-3 text-center text-slate-500 print:border print:border-black print:py-1.5 print:text-black border border-slate-300">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 print:border print:border-black print:py-1.5 print:text-black border border-slate-300">
                        <div className="font-medium text-slate-900">{item.day_name}</div>
                        <div className="text-xs text-slate-500 print:text-black">{item.block_session}</div>
                      </td>
                      <td className="px-4 py-3 print:border print:border-black print:py-1.5 print:text-black border border-slate-300">
                        <span className="rounded-lg bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700 print:bg-transparent print:p-0 print:text-black">
                          {item.rombel_name}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 print:border print:border-black print:py-1.5 print:text-black border border-slate-300">
                        {item.subject_name}
                      </td>
                      <td className="px-4 py-3 print:border print:border-black print:py-1.5 print:text-black border border-slate-300">
                        <div className="text-slate-700 print:text-black">{item.teacher_name || "-"}</div>
                        {item.room_name && (
                          <div className="text-xs text-slate-500 print:text-black">Ruang: {item.room_name}</div>
                        )}
                      </td>
                      {isAdmin && (<td className="print:hidden px-4 py-3 text-right border border-slate-300">
                        <div className="inline-flex items-center gap-1">
                          {!isSiswa && (
                            <a
                              href={`/presensi?rombel=${encodeURIComponent(item.rombel_name)}&subject=${encodeURIComponent(item.subject_name)}&openForm=1`}
                              className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2 py-1 text-[11px] font-semibold text-teal-700 hover:bg-teal-100 transition-colors"
                              title="Buka Form Presensi & Jurnal untuk jadwal ini"
                            >
                              Isi Jurnal
                            </a>
                          )}
                          <button
                            onClick={() => handleEdit(item)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-600 transition-colors"
                            title="Edit jadwal"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id, item.subject_name, item.rombel_name)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                            title="Hapus jadwal"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>)}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Kolom Tanda Tangan Kepala Sekolah */}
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


