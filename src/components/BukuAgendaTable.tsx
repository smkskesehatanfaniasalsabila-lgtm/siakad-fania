"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Printer, Plus } from "lucide-react";

interface JournalRow {
  id: string;
  date: string;
  rombel_name: string;
  subject_name: string;
  teacher_name?: string | null;
  topic?: string | null;
  notes?: string | null;
}

interface BukuAgendaTableProps {
  journals: JournalRow[];
  teacherName: string;
  onQuickAdd?: (dateStr: string) => void;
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
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function parseNotes(raw?: string | null) {
  const text = raw || "";
  const jamMatch = text.match(/Jam Ke:\s*([^|]+)/i);
  const prMatch = text.match(/PR\/Tugas:\s*(Ada|Tidak)/i);
  const cleanKet = text
    .replace(/Jam Ke:\s*[^|]+\|?\s*/gi, "")
    .replace(/PR\/Tugas:\s*(Ada|Tidak)\s*\|?\s*/gi, "")
    .trim();
  return {
    jamKe: jamMatch ? jamMatch[1].trim() : "",
    pr: prMatch ? (prMatch[1] as "Ada" | "Tidak") : "",
    ket: cleanKet,
  };
}

export default function BukuAgendaTable({ journals, teacherName, onQuickAdd }: BukuAgendaTableProps) {
  const [weekStart, setWeekStart] = useState<Date>(() => getMonday(new Date()));

  const weekDays = useMemo(() => {
    return HARI_ORDER.map((hari, idx) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + idx);
      const iso = formatISO(d);
      const dayJournals = journals.filter((j) => j.date === iso);
      return {
        no: idx + 1,
        hari,
        dateObj: d,
        iso,
        labelTgl: formatIndo(d),
        rows: dayJournals,
      };
    });
  }, [weekStart, journals]);

  const shiftWeek = (offset: number) => {
    const next = new Date(weekStart);
    next.setDate(weekStart.getDate() + offset * 7);
    setWeekStart(next);
  };

  const todayStr = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="bg-white rounded-2xl border border-[#cfe0da] p-5 shadow-sm mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 print:hidden">
        <div>
          <h2 className="text-base font-bold text-slate-800">BUKU AGENDA MINGGUAN (Senin – Sabtu)</h2>
          <p className="text-xs text-slate-500">
            Format resmi sesuai buku agenda fisik. Klik <b>+ Isi</b> pada hari yang diinginkan untuk langsung menulis materi.
          </p>
        </div>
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
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#115e59]"
          >
            <Printer className="h-3.5 w-3.5" /> Cetak Agenda
          </button>
        </div>
      </div>

      {/* Judul saat Cetak */}
      <div className="hidden print:block text-center mb-4">
        <h2 className="text-lg font-bold tracking-wide text-black underline">BUKU AGENDA</h2>
      </div>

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
              <th rowSpan={2} className="border border-slate-300 print:border-black px-3 py-2 w-28 text-center">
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
                  <tr key={`${day.iso}-${subIdx}`} className="hover:bg-teal-50/30">
                    {subIdx === 0 && (
                      <>
                        <td
                          rowSpan={rowList.length}
                          className="border border-slate-300 print:border-black px-2 py-2 text-center font-semibold align-top"
                        >
                          {day.no}
                        </td>
                        <td
                          rowSpan={rowList.length}
                          className="border border-slate-300 print:border-black px-3 py-2 align-top"
                        >
                          <div className="font-semibold text-slate-800 print:text-black">{day.hari}</div>
                          <div className="text-[11px] text-slate-500 print:text-black">{day.labelTgl}</div>
                          {onQuickAdd && (
                            <button
                              type="button"
                              onClick={() => onQuickAdd(day.iso)}
                              className="print:hidden mt-1.5 inline-flex items-center gap-0.5 rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 border border-teal-200 hover:bg-teal-100"
                            >
                              <Plus className="h-3 w-3" /> Isi Materi
                            </button>
                          )}
                        </td>
                      </>
                    )}
                    <td className="border border-slate-300 print:border-black px-2 py-2 text-center">
                      {j ? j.rombel_name : ""}
                    </td>
                    <td className="border border-slate-300 print:border-black px-2 py-2 text-center">
                      {parsed.jamKe || (j ? "-" : "")}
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
                    <td className="border border-slate-300 print:border-black px-2 py-2 text-center font-bold text-teal-700 print:text-black">
                      {parsed.pr === "Ada" ? "✓" : ""}
                    </td>
                    <td className="border border-slate-300 print:border-black px-2 py-2 text-center font-bold text-slate-600 print:text-black">
                      {parsed.pr === "Tidak" ? "✓" : ""}
                    </td>
                    <td className="border border-slate-300 print:border-black px-2 py-2 text-slate-600 print:text-black">
                      {parsed.ket}
                    </td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>
      </div>

      {/* Blok Tanda Tangan Resmi (Tampil saat Cetak) */}
      <div className="hidden print:flex justify-between mt-10 px-6 text-xs text-black">
        <div>
          <p>Mengetahui,</p>
          <p>WKS. Bid. Kurikulum</p>
          <div className="h-16" />
          <p className="font-semibold underline">Zulfahmi, S.Pd.</p>
        </div>
        <div>
          <p>Jambi, {todayStr}</p>
          <p>Guru Bidang Studi</p>
          <div className="h-16" />
          <p className="font-semibold underline">{teacherName || "................................"}</p>
        </div>
      </div>
    </div>
  );
}
