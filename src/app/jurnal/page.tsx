"use client";

import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Printer,
  FileDown,
  Plus,
  Check,
  Trash2,
} from "lucide-react";

interface JournalRow {
  id: string;
  journal_date: string;
  rombel_name: string;
  subject_name: string;
  teacher_name?: string | null;
  topic?: string | null;
  notes?: string | null;
}

const HARI_ORDER = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function getMonday(d: Date) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setDate(diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function formatISO(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatIndo(d: Date) {
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function parseNotes(raw?: string | null) {
  const text = raw || "";
  const jamMatch = text.match(/Jam Ke:\s*([^|]+)/i);
  const prMatch = text.match(/PR\/Tugas:\s*(Ada|Tidak)/i);
  const cleanKet = text
    .replace(/Jam Ke:\s*[^|]+\|?\s*/gi, "")
    .replace(/PR\/Tugas:\s*(Ada|Tidak)\s*\|?\s*/gi, "")
    .replace(/^\s*\|\s*|\s*\|\s*$/g, "")
    .trim();
  return {
    jamKe: jamMatch ? jamMatch[1].trim() : "",
    pr: prMatch ? (prMatch[1] as "Ada" | "Tidak") : "",
    ket: cleanKet,
  };
}

function buildNotes(jamKe: string, pr: string, ket: string) {
  return [
    jamKe.trim() ? `Jam Ke: ${jamKe.trim()}` : "",
    pr ? `PR/Tugas: ${pr}` : "",
    ket.trim(),
  ]
    .filter(Boolean)
    .join(" | ");
}

export default function JurnalPage() {
  const [items, setItems] = useState<JournalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [weekStart, setWeekStart] = useState<Date>(() => getMonday(new Date()));
  const [teacherName, setTeacherName] = useState("");
  const [wakaName, setWakaName] = useState("Zulfahmi, S.Pd.");

  // Quick modal state untuk "+ Isi Materi"
  const [quickDate, setQuickDate] = useState<string | null>(null);
  const [qRombel, setQRombel] = useState("X FAR-A");
  const [qSubject, setQSubject] = useState("");
  const [qJam, setQJam] = useState("1 - 2");
  const [qMateri, setQMateri] = useState("");
  const [qPr, setQPr] = useState<"Tidak" | "Ada">("Tidak");
  const [qKet, setQKet] = useState("");
  const [saving, setSaving] = useState(false);
  const [rombelOptions, setRombelOptions] = useState<string[]>([]);
  const [subjectOptions, setSubjectOptions] = useState<string[]>([]);

  const fetchData = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("md_journals")
      .select("id, journal_date, rombel_name, subject_name, teacher_name, topic, notes")
      .order("journal_date", { ascending: true })
      .order("created_at", { ascending: true });
    if (data) setItems(data as JournalRow[]);

    const [rombelRes, subjectRes] = await Promise.all([
      supabase.from("md_rombels").select("name").order("name", { ascending: true }),
      supabase.from("md_subjects").select("*").limit(500),
    ]);

    if (rombelRes.data && rombelRes.data.length > 0) {
      const rNames = Array.from(
        new Set(
          rombelRes.data
            .map((r: any) => String(r.name || r.rombel_name || "").trim())
            .filter(Boolean)
        )
      ).sort((a, b) => a.localeCompare(b, "id"));
      setRombelOptions(rNames);
      if (rNames.length > 0 && !rNames.includes(qRombel)) setQRombel(rNames[0]);
    }

    if (subjectRes.data && subjectRes.data.length > 0) {
      const sNames = Array.from(
        new Set(
          subjectRes.data
            .map((s: any) => String(s.name || s.subject_name || s.nama_mapel || "").trim())
            .filter(Boolean)
        )
      ).sort((a, b) => a.localeCompare(b, "id"));
      setSubjectOptions(sNames);
      if (sNames.length > 0 && !qSubject) setQSubject(sNames[0]);
    }
    setLoading(false);
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem("siakad_session") || localStorage.getItem("user");
      if (raw) {
        const parsed = JSON.parse(raw);
        setTeacherName(parsed.full_name || parsed.name || parsed.teacher_name || "");
      }
    } catch {}
    fetchData();
  }, []);

  const weekDays = useMemo(() => {
    return HARI_ORDER.map((hari, idx) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + idx);
      const iso = formatISO(d);
      const rows = items.filter((j) => j.journal_date === iso);
      return { no: idx + 1, hari, dateObj: d, iso, labelTgl: formatIndo(d), rows };
    });
  }, [weekStart, items]);

  const shiftWeek = (offset: number) => {
    const next = new Date(weekStart);
    next.setDate(weekStart.getDate() + offset * 7);
    setWeekStart(next);
  };

  // Klik langsung centang Ada / Tidak pada tabel!
  const togglePR = async (row: JournalRow, status: "Ada" | "Tidak") => {
    const parsed = parseNotes(row.notes);
    const newPr = parsed.pr === status ? "" : status;
    const newNotes = buildNotes(parsed.jamKe, newPr, parsed.ket) || null;

    // Optimistic update agar langsung terasa instan
    setItems((prev) =>
      prev.map((it) => (it.id === row.id ? { ...it, notes: newNotes } : it))
    );

    await supabase.from("md_journals").update({ notes: newNotes }).eq("id", row.id);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus catatan jurnal ini?")) return;
    const { error } = await supabase.from("md_journals").delete().eq("id", id);
    if (!error) setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleQuickSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickDate || !qMateri.trim()) return;
    setSaving(true);
    const composedNotes = buildNotes(qJam, qPr, qKet) || null;
    const { error } = await supabase.from("md_journals").insert([
      {
        journal_date: quickDate,
        rombel_name: qRombel,
        subject_name: qSubject.trim() || "-",
        teacher_name: teacherName || null,
        topic: qMateri.trim(),
        present_count: 0,
        absent_count: 0,
        notes: composedNotes,
      },
    ]);
    setSaving(false);
    if (!error) {
      setQuickDate(null);
      setQMateri("");
      setQKet("");
      fetchData();
    }
  };

  const todayStr = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const handleExportDoc = () => {
    const rowsHtml = weekDays
      .map((day) => {
        const list = day.rows.length > 0 ? day.rows : [null];
        return list
          .map((j, subIdx) => {
            const parsed = j ? parseNotes(j.notes) : { jamKe: "", pr: "", ket: "" };
            return `
              <tr>
                ${
                  subIdx === 0
                    ? `<td rowspan="${list.length}" style="border:1px solid #000;padding:6px;text-align:center;vertical-align:top;">${day.no}</td>
                       <td rowspan="${list.length}" style="border:1px solid #000;padding:6px;vertical-align:top;"><b>${day.hari}</b><br/>${day.labelTgl}</td>`
                    : ""
                }
                <td style="border:1px solid #000;padding:6px;text-align:center;">${j ? j.rombel_name : ""}</td>
                <td style="border:1px solid #000;padding:6px;text-align:center;">${parsed.jamKe}</td>
                <td style="border:1px solid #000;padding:6px;">${j ? `${j.topic || "-"}<br/><small>${j.subject_name || ""}</small>` : ""}</td>
                <td style="border:1px solid #000;padding:6px;text-align:center;">${parsed.pr === "Ada" ? "&#10003;" : ""}</td>
                <td style="border:1px solid #000;padding:6px;text-align:center;">${parsed.pr === "Tidak" ? "&#10003;" : ""}</td>
                <td style="border:1px solid #000;padding:6px;">${parsed.ket}</td>
              </tr>
            `;
          })
          .join("");
      })
      .join("");

    const docHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:w="urn:schemas-microsoft-com:office:word"
            xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"><title>Buku Agenda Mingguan</title></head>
      <body style="font-family:Arial,sans-serif;font-size:10.5pt;">
        <h2 style="text-align:center;text-decoration:underline;margin-bottom:4px;">BUKU AGENDA</h2>
        <p style="text-align:center;margin-top:0;font-size:9.5pt;">
          Periode: ${formatIndo(weekDays[0].dateObj)} s.d. ${formatIndo(weekDays[5].dateObj)}
        </p>
        <table style="width:100%;border-collapse:collapse;font-size:10pt;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th rowspan="2" style="border:1px solid #000;padding:6px;width:36px;">No.</th>
              <th rowspan="2" style="border:1px solid #000;padding:6px;width:110px;">Hari / Tggl</th>
              <th rowspan="2" style="border:1px solid #000;padding:6px;width:90px;">Kelas</th>
              <th rowspan="2" style="border:1px solid #000;padding:6px;width:65px;">Jam Ke</th>
              <th rowspan="2" style="border:1px solid #000;padding:6px;">Materi</th>
              <th colspan="2" style="border:1px solid #000;padding:6px;">PR / Tugas Siswa</th>
              <th rowspan="2" style="border:1px solid #000;padding:6px;width:120px;">Ket</th>
            </tr>
            <tr style="background:#f1f5f9;">
              <th style="border:1px solid #000;padding:4px;width:45px;">Ada</th>
              <th style="border:1px solid #000;padding:4px;width:45px;">Tidak</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <table style="width:100%;margin-top:42px;font-size:10pt;">
          <tr>
            <td style="width:50%;">
              Mengetahui,<br/>WKS. Bid. Kurikulum
              <br/><br/><br/><br/>
              <u><b>${wakaName || "Zulfahmi, S.Pd."}</b></u>
            </td>
            <td style="width:50%;">
              Jambi, ${todayStr}<br/>Guru Bidang Studi
              <br/><br/><br/><br/>
              <u><b>${teacherName || "................................"}</b></u>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(["\ufeff", docHtml], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Buku-Agenda-${formatISO(weekDays[0].dateObj)}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <div className="flex items-center gap-2 text-[#0f766e]">
            <BookOpen className="h-5 w-5" />
            <h1 className="text-xl font-bold text-slate-800">Jurnal Mengajar / Buku Agenda</h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Klik langsung kotak <b>Ada / Tidak</b> pada kolom PR untuk mencentang secara otomatis.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={wakaName}
            onChange={(e) => setWakaName(e.target.value)}
            className="rounded-lg border border-[#cfe0da] bg-white px-3 py-1.5 text-xs text-slate-700 w-44 focus:border-teal-500 focus:outline-none"
            title="Nama WKS. Bid. Kurikulum untuk tanda tangan"
          />
          <button
            type="button"
            onClick={handleExportDoc}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            <FileDown className="h-3.5 w-3.5" /> Unduh .doc
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#115e59]"
          >
            <Printer className="h-3.5 w-3.5" /> Cetak F4
          </button>
        </div>
      </div>

      {/* Card Buku Agenda */}
      <div className="bg-white rounded-2xl border border-[#cfe0da] p-5 shadow-sm print:border-none print:shadow-none print:p-0">
        {/* Navigasi Minggu */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 print:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftWeek(-1)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#cfe0da] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Minggu Lalu
            </button>
            <span className="rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 border border-teal-200">
              {formatIndo(weekDays[0].dateObj)} – {formatIndo(weekDays[5].dateObj)}
            </span>
            <button
              type="button"
              onClick={() => shiftWeek(1)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#cfe0da] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Minggu Depan <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {loading && <span className="text-xs text-slate-400">Memuat data...</span>}
        </div>

        {/* Judul saat Cetak */}
        <div className="text-center mb-4">
          <h2 className="text-lg font-bold tracking-wide text-slate-800 print:text-black underline">
            BUKU AGENDA
          </h2>
          <p className="text-xs text-slate-500 print:text-black">
            Periode: {formatIndo(weekDays[0].dateObj)} – {formatIndo(weekDays[5].dateObj)}
          </p>
        </div>

        {/* Tabel Senin – Sabtu */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-slate-300 text-xs print:border-black print:text-[11px]">
            <thead className="bg-slate-100 text-slate-700 print:bg-slate-100 print:text-black">
              <tr>
                <th rowSpan={2} className="border border-slate-300 print:border-black px-2 py-2 w-10 text-center">
                  No.
                </th>
                <th rowSpan={2} className="border border-slate-300 print:border-black px-3 py-2 w-32 text-center">
                  Hari / Tggl
                </th>
                <th rowSpan={2} className="border border-slate-300 print:border-black px-3 py-2 w-24 text-center">
                  Kelas
                </th>
                <th rowSpan={2} className="border border-slate-300 print:border-black px-2 py-2 w-20 text-center">
                  Jam Ke
                </th>
                <th rowSpan={2} className="border border-slate-300 print:border-black px-3 py-2 text-center">
                  Materi
                </th>
                <th colSpan={2} className="border border-slate-300 print:border-black px-2 py-1.5 text-center">
                  PR / Tugas Siswa
                </th>
                <th rowSpan={2} className="border border-slate-300 print:border-black px-3 py-2 w-36 text-center">
                  Ket
                </th>
                <th rowSpan={2} className="print:hidden border border-slate-300 px-2 py-2 w-12 text-center">
                  Aksi
                </th>
              </tr>
              <tr>
                <th className="border border-slate-300 print:border-black px-2 py-1 w-14 text-center">Ada</th>
                <th className="border border-slate-300 print:border-black px-2 py-1 w-14 text-center">Tidak</th>
              </tr>
            </thead>
            <tbody>
              {weekDays.map((day) => {
                const rowList = day.rows.length > 0 ? day.rows : [null];
                return rowList.map((j, subIdx) => {
                  const parsed = j ? parseNotes(j.notes) : { jamKe: "", pr: "", ket: "" };
                  return (
                    <tr key={`${day.iso}-${subIdx}`} className="hover:bg-teal-50/20">
                      {subIdx === 0 && (
                        <>
                          <td
                            rowSpan={rowList.length}
                            className="border border-slate-300 print:border-black px-2 py-2.5 text-center font-semibold align-top"
                          >
                            {day.no}
                          </td>
                          <td
                            rowSpan={rowList.length}
                            className="border border-slate-300 print:border-black px-3 py-2.5 align-top"
                          >
                            <div className="font-semibold text-slate-800 print:text-black">{day.hari}</div>
                            <div className="text-[11px] text-slate-500 print:text-black">{day.labelTgl}</div>
                            <button
                              type="button"
                              onClick={() => setQuickDate(day.iso)}
                              className="print:hidden mt-1.5 inline-flex items-center gap-0.5 rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 border border-teal-200 hover:bg-teal-100"
                            >
                              <Plus className="h-3 w-3" /> Isi Materi
                            </button>
                          </td>
                        </>
                      )}
                      <td className="border border-slate-300 print:border-black px-2 py-2 text-center">
                        {j ? j.rombel_name : ""}
                      </td>
                      <td className="border border-slate-300 print:border-black px-2 py-2 text-center">
                        {j ? parsed.jamKe || "-" : ""}
                      </td>
                      <td className="border border-slate-300 print:border-black px-3 py-2">
                        {j ? (
                          <div>
                            <div className="font-medium text-slate-800 print:text-black">{j.topic || "-"}</div>
                            <div className="text-[10px] text-slate-500 print:text-black">{j.subject_name}</div>
                          </div>
                        ) : (
                          <span className="text-slate-300 italic print:hidden">Belum diisi</span>
                        )}
                      </td>
                      {/* Kolom ADA — bisa langsung diklik */}
                      <td className="border border-slate-300 print:border-black p-0 text-center">
                        {j && (
                          <button
                            type="button"
                            onClick={() => togglePR(j, "Ada")}
                            title="Klik untuk centang Ada"
                            className="w-full h-full min-h-[38px] flex items-center justify-center hover:bg-teal-50 transition"
                          >
                            {parsed.pr === "Ada" && (
                              <Check className="h-4 w-4 text-teal-700 print:text-black" />
                            )}
                          </button>
                        )}
                      </td>
                      {/* Kolom TIDAK — bisa langsung diklik */}
                      <td className="border border-slate-300 print:border-black p-0 text-center">
                        {j && (
                          <button
                            type="button"
                            onClick={() => togglePR(j, "Tidak")}
                            title="Klik untuk centang Tidak"
                            className="w-full h-full min-h-[38px] flex items-center justify-center hover:bg-rose-50 transition"
                          >
                            {parsed.pr === "Tidak" && (
                              <Check className="h-4 w-4 text-rose-600 print:text-black" />
                            )}
                          </button>
                        )}
                      </td>
                      <td className="border border-slate-300 print:border-black px-2 py-2 text-slate-600 print:text-black">
                        {parsed.ket}
                      </td>
                      <td className="print:hidden border border-slate-300 px-1 py-2 text-center">
                        {j && (
                          <button
                            type="button"
                            onClick={() => handleDelete(j.id)}
                            className="rounded p-1 text-rose-500 hover:bg-rose-50"
                            title="Hapus"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                });
              })}
            </tbody>
          </table>
        </div>

        {/* Blok Tanda Tangan Resmi (Selalu tampil di layar & cetak!) */}
        <div className="flex justify-between mt-10 px-6 text-xs text-slate-800 print:text-black">
          <div>
            <p>Mengetahui,</p>
            <p>WKS. Bid. Kurikulum</p>
            <div className="h-16" />
            <p className="font-semibold underline">{wakaName || "Zulfahmi, S.Pd."}</p>
          </div>
          <div>
            <p>Jambi, {todayStr}</p>
            <p>Guru Bidang Studi</p>
            <div className="h-16" />
            <p className="font-semibold underline">
              {teacherName || "................................"}
            </p>
          </div>
        </div>
      </div>

      {/* Modal Tambah Materi Cepat */}
      {quickDate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 print:hidden">
          <form
            onSubmit={handleQuickSave}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-800">
              Tambah Materi Jurnal ({quickDate})
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Kelas</label>
                <select
                  value={qRombel}
                  onChange={(e) => setQRombel(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  required
                >
                  {rombelOptions.length === 0 ? (
                    <option value={qRombel}>{qRombel || "Memuat kelas..."}</option>
                  ) : (
                    rombelOptions.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Jam Ke</label>
                <input
                  value={qJam}
                  onChange={(e) => setQJam(e.target.value)}
                  placeholder="1 - 2"
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Mata Pelajaran</label>
              <select
                value={qSubject}
                onChange={(e) => setQSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                required
              >
                {subjectOptions.length === 0 ? (
                  <option value={qSubject}>{qSubject || "Memuat mata pelajaran..."}</option>
                ) : (
                  subjectOptions.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Materi Pembelajaran *</label>
              <input
                required
                value={qMateri}
                onChange={(e) => setQMateri(e.target.value)}
                placeholder="Tuliskan pokok materi..."
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">PR / Tugas Siswa</label>
                <select
                  value={qPr}
                  onChange={(e) => setQPr(e.target.value as "Ada" | "Tidak")}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                >
                  <option value="Tidak">Tidak</option>
                  <option value="Ada">Ada</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Ket</label>
                <input
                  value={qKet}
                  onChange={(e) => setQKet(e.target.value)}
                  placeholder="Opsional"
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuickDate(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#0f766e] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#115e59] disabled:opacity-60"
              >
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}


