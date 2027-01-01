"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  CheckSquare,
  Save,
  FileDown,
  Search,
  Check,
  CheckCircle2,
} from "lucide-react";

type AttStatus = "H" | "S" | "I" | "A" | "";

interface StudentRow {
  id: string;
  full_name: string;
  nis: string;
  rombel_name: string;
}

// Map: studentId -> day(1..31) -> AttStatus
type MonthAttMap = Record<string, Record<number, AttStatus>>;

function daysInMonth(year: number, month1Based: number) {
  return new Date(year, month1Based, 0).getDate();
}

export default function PresensiPage() {
  const router = useRouter();
  const now = new Date();

  useEffect(() => {
    try {
      const raw = localStorage.getItem("siakad_session") || localStorage.getItem("user");
      if (raw) {
        const parsed = JSON.parse(raw);
        const role = String(parsed.role || parsed.user_role || "").toLowerCase();
        if (role === "siswa" || role === "student") {
          router.replace("/portal-siswa/presensi");
        }
      }
    } catch {}
  }, [router]);
  const defaultMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const [rombelOptions, setRombelOptions] = useState<string[]>([]);
  const [selectedRombel, setSelectedRombel] = useState("");
  const [search, setSearch] = useState("");
  const [monthValue, setMonthValue] = useState(defaultMonthStr); // YYYY-MM
  const [activeDay, setActiveDay] = useState<number>(now.getDate());

  const [students, setStudents] = useState<StudentRow[]>([]);
  const [attMap, setAttMap] = useState<MonthAttMap>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [teacherName, setTeacherName] = useState("");
  const [wakaName] = useState("Zulfahmi, S.Pd.");

  const [yearNum, monthNum] = useMemo(() => {
    const [y, m] = monthValue.split("-").map(Number);
    return [y || now.getFullYear(), m || now.getMonth() + 1];
  }, [monthValue]);

  const totalDays = useMemo(
    () => daysInMonth(yearNum, monthNum),
    [yearNum, monthNum]
  );

  const dayList = useMemo(
    () => Array.from({ length: totalDays }, (_, i) => i + 1),
    [totalDays]
  );

  useEffect(() => {
    if (activeDay > totalDays) setActiveDay(totalDays);
  }, [totalDays, activeDay]);

  const storageKey = useMemo(
    () => `absen_cepat_${selectedRombel}_${monthValue}`,
    [selectedRombel, monthValue]
  );

  // Load nama guru login & master kelas Admin
  useEffect(() => {
    try {
      const raw =
        localStorage.getItem("siakad_session") || localStorage.getItem("user");
      if (raw) {
        const parsed = JSON.parse(raw);
        setTeacherName(
          parsed.full_name || parsed.name || parsed.teacher_name || ""
        );
      }
    } catch {}

    const loadMaster = async () => {
      const { data } = await supabase
        .from("md_rombels")
        .select("name")
        .order("name", { ascending: true });

      if (data && data.length > 0) {
        const rNames = Array.from(
          new Set(
            data
              .map((r: any) => String(r.name || r.rombel_name || "").trim())
              .filter(Boolean)
          )
        ).sort((a, b) => a.localeCompare(b, "id"));
        setRombelOptions(rNames);
        if (rNames.length > 0) setSelectedRombel(rNames[0]);
      }
    };

    loadMaster();
  }, []);

  // Load siswa sesuai kelas terpilih + data absensi bulan tsb
  useEffect(() => {
    if (!selectedRombel) return;

    const loadData = async () => {
      setLoading(true);
      const { data: stData } = await supabase
        .from("md_students")
        .select("*")
        .limit(2000);

      const filtered = (stData || [])
        .filter((s: any) => {
          const r = String(
            s.rombel_name || s.rombel || s.class_name || ""
          ).trim();
          return r.toLowerCase() === selectedRombel.toLowerCase();
        })
        .map((s: any) => ({
          id: String(s.id),
          full_name: String(s.full_name || s.name || "-"),
          nis: String(s.nis || s.nipd || s.nisn || "-"),
          rombel_name: String(
            s.rombel_name || s.rombel || s.class_name || selectedRombel
          ),
        }))
        .sort((a, b) => a.full_name.localeCompare(b.full_name, "id"));

      setStudents(filtered);

      const nextMap: MonthAttMap = {};
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) Object.assign(nextMap, JSON.parse(saved));
      } catch {}
      try {
        if (selectedRombel && monthValue) {
          const { data: rowsDb } = await supabase
            .from("student_attendances")
            .select("student_id, day_num, status")
            .eq("rombel_name", selectedRombel)
            .eq("month_key", monthValue);
          if (rowsDb && rowsDb.length > 0) {
            for (const r of rowsDb) {
              const sid = String(r.student_id);
              if (!nextMap[sid]) nextMap[sid] = {};
              nextMap[sid][Number(r.day_num)] = r.status;
            }
          }
        }
      } catch {}

      setAttMap(nextMap);
      setLoading(false);
    };

    loadData();
  }, [selectedRombel, storageKey]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q)
    );
  }, [students, search]);

  const setStatus = (studentId: string, day: number, status: AttStatus) => {
    setAttMap((prev) => {
      const current = prev[studentId] || {};
      const nextStatus: AttStatus = current[day] === status ? "" : status;
      return {
        ...prev,
        [studentId]: { ...current, [day]: nextStatus },
      };
    });
  };

  const handleCheckAllHadir = () => {
    setAttMap((prev) => {
      const updated: MonthAttMap = { ...prev };
      filteredStudents.forEach((s) => {
        updated[s.id] = { ...(updated[s.id] || {}), [activeDay]: "H" };
      });
      return updated;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      localStorage.setItem(storageKey, JSON.stringify(attMap));

      const upsertRows: {
        student_id: string;
        rombel_name: string;
        month_key: string;
        day_num: number;
        status: string;
      }[] = [];

      for (const [sid, days] of Object.entries(attMap)) {
        if (!days) continue;
        for (const [dayStr, st] of Object.entries(days)) {
          if (st) {
            upsertRows.push({
              student_id: String(sid),
              rombel_name: String(selectedRombel || ""),
              month_key: String(monthValue || ""),
              day_num: Number(dayStr),
              status: String(st),
            });
          }
        }
      }

      if (upsertRows.length > 0) {
        const { error: upsertErr } = await supabase
          .from("student_attendances")
          .upsert(upsertRows, { onConflict: "student_id,month_key,day_num" });
        if (upsertErr) {
          alert("GAGAL SIMPAN KE SUPABASE: " + upsertErr.message);
          setSavedNotice("Gagal menyimpan ke server: " + upsertErr.message);
          return;
        }
      }

      setSavedNotice("Data presensi berhasil disimpan ke server!");
      setTimeout(() => setSavedNotice(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const renderBadge = (status: AttStatus) => {
    if (status === "H")
      return <span className="font-bold text-emerald-700">✓</span>;
    if (status === "S")
      return <span className="font-bold text-amber-600">S</span>;
    if (status === "I")
      return <span className="font-bold text-sky-600">I</span>;
    if (status === "A")
      return <span className="font-bold text-rose-600">A</span>;
    return null;
  };

  const handleExportDoc = () => {
    const todayStr = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const dayHeaders = dayList
      .map(
        (d) =>
          `<th style="border:1px solid #000;padding:2px;font-size:7.5pt;width:18px;">${d}</th>`
      )
      .join("");

    const rowsHtml = filteredStudents
      .map((s, idx) => {
        const row = attMap[s.id] || {};
        const cells = dayList
          .map((d) => {
            const st = row[d] || "";
            const sym = st === "H" ? "&#10003;" : st;
            return `<td style="border:1px solid #000;padding:2px;text-align:center;font-size:7.5pt;">${sym}</td>`;
          })
          .join("");
        return `
          <tr>
            <td style="border:1px solid #000;padding:3px;text-align:center;font-size:8pt;">${idx + 1}</td>
            <td style="border:1px solid #000;padding:3px;font-size:8pt;">${s.nis}</td>
            <td style="border:1px solid #000;padding:3px;font-size:8pt;white-space:nowrap;">${s.full_name}</td>
            ${cells}
          </tr>
        `;
      })
      .join("");

    const docHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:w="urn:schemas-microsoft-com:office:word"
            xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"><title>Absensi Siswa ${selectedRombel}</title></head>
      <body style="font-family:Arial,sans-serif;font-size:9pt;">
        <h2 style="text-align:center;text-decoration:underline;margin-bottom:4px;">DAFTAR HADIR SISWA (ABSEN CEPAT)</h2>
        <p style="text-align:center;margin-top:0;font-size:8.5pt;">
          Kelas: <b>${selectedRombel}</b> &nbsp;|&nbsp; Bulan: <b>${monthValue}</b>
        </p>
        <table style="width:100%;border-collapse:collapse;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th rowspan="2" style="border:1px solid #000;padding:3px;width:24px;">NO</th>
              <th rowspan="2" style="border:1px solid #000;padding:3px;width:72px;">NIPD/NIS</th>
              <th rowspan="2" style="border:1px solid #000;padding:3px;text-align:left;">NAMA SISWA</th>
              <th colspan="${totalDays}" style="border:1px solid #000;padding:3px;">TANGGAL / BULAN (${monthValue})</th>
            </tr>
            <tr style="background:#f1f5f9;">${dayHeaders}</tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <table style="width:100%;margin-top:32px;font-size:9pt;">
          <tr>
            <td style="width:50%;">
              Mengetahui,<br/>WKS. Bid. Kurikulum
              <br/><br/><br/><br/>
              <u><b>${wakaName}</b></u>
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
    a.download = `Absensi-${selectedRombel}-${monthValue}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="bg-white rounded-2xl border border-[#cfe0da] p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-3.5 py-2 text-xs font-semibold text-white">
            <CheckSquare className="h-4 w-4" />
            Absen Cepat (1–31)
          </div>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> {savedNotice}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115e59] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Menyimpan..." : "Simpan Data"}
          </button>
          <button
            type="button"
            onClick={handleExportDoc}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563eb] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            <FileDown className="h-3.5 w-3.5" /> Unduh F4 (.doc)
          </button>
        </div>
      </div>

      {/* Filter & Tabel */}
      <div className="bg-white rounded-2xl border border-[#cfe0da] p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Filter Kelas (Data Master Admin)
            </label>
            <select
              value={selectedRombel}
              onChange={(e) => setSelectedRombel(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
            >
              {rombelOptions.length === 0 ? (
                <option value="">Memuat kelas...</option>
              ) : (
                rombelOptions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Cari Nama / NIS Siswa
            </label>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ketik nama atau NIS siswa..."
                className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Bulan &amp; Tahun
            </label>
            <input
              type="month"
              value={monthValue}
              onChange={(e) => setMonthValue(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-4 flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Tanggal Pertemuan Aktif
              </label>
              <select
                value={activeDay}
                onChange={(e) => setActiveDay(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
              >
                {dayList.map((d) => (
                  <option key={d} value={d}>
                    Tgl {d}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleCheckAllHadir}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
            >
              <Check className="h-3.5 w-3.5" /> Ceklis Semua Hadir
            </button>
          </div>
        </div>

        {/* Keterangan Singkat */}
        <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-2 pt-1">
          <span>
            <b>Cara Absen Cepat:</b> Klik <b>Ceklis Semua Hadir</b> untuk Tgl {activeDay}, lalu ubah hanya siswa yang tidak hadir lewat tombol:
          </span>
          <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-emerald-700 font-semibold">✓ = Hadir</span>
          <span className="rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-amber-700 font-semibold">S = Sakit</span>
          <span className="rounded bg-sky-50 border border-sky-200 px-1.5 py-0.5 text-sky-700 font-semibold">I = Izin</span>
          <span className="rounded bg-rose-50 border border-rose-200 px-1.5 py-0.5 text-rose-700 font-semibold">A = Alpa</span>
        </div>

        {/* Tabel Absen Cepat (1 - 31) */}
        <div className="overflow-x-auto rounded-xl border border-slate-400">
          <table className="w-full border-collapse text-xs">
            <thead className="bg-slate-100 text-slate-800">
              <tr>
                <th
                  rowSpan={2}
                  className="border-b border-r border-slate-300 px-2 py-2 w-10 text-center"
                >
                  NO
                </th>
                <th
                  rowSpan={2}
                  className="border-b border-r border-slate-300 px-2.5 py-2 w-28 text-center"
                >
                  NIPD/NIS
                </th>
                <th
                  rowSpan={2}
                  className="border-b border-r border-slate-300 px-3 py-2 min-w-[190px] text-left sticky left-0 bg-slate-100 z-10"
                >
                  NAMA SISWA
                </th>
                <th
                  rowSpan={2}
                  className="border-b border-r border-slate-300 px-2 py-2 w-32 text-center bg-teal-50/70"
                >
                  Eksekusi Cepat
                  <div className="text-[10px] font-normal text-teal-700">
                    (Tgl {activeDay})
                  </div>
                </th>
                <th
                  colSpan={totalDays}
                  className="border-b border-slate-300 px-2 py-1.5 text-center font-bold"
                >
                  TANGGAL / BULAN ({monthValue})
                </th>
              </tr>
              <tr>
                {dayList.map((d) => (
                  <th
                    key={d}
                    onClick={() => setActiveDay(d)}
                    className={`border-b border-r border-slate-300 px-1 py-1.5 w-7 text-center text-[10px] cursor-pointer ${
                      d === activeDay
                        ? "bg-teal-600 text-white font-bold"
                        : "hover:bg-slate-200"
                    }`}
                  >
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {loading ? (
                <tr>
                  <td
                    colSpan={4 + totalDays}
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    Memuat data siswa kelas {selectedRombel}...
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={4 + totalDays}
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    Tidak ada siswa pada kelas <b>{selectedRombel}</b>.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s, idx) => {
                  const row = attMap[s.id] || {};
                  const activeSt = row[activeDay] || "";
                  return (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="border-r border-slate-300 px-2 py-1.5 text-center text-slate-600">
                        {idx + 1}
                      </td>
                      <td className="border-r border-slate-300 px-2.5 py-1.5 text-center font-mono text-[11px] text-slate-600">
                        {s.nis}
                      </td>
                      <td className="border-r border-slate-300 px-3 py-1.5 font-semibold text-slate-800 sticky left-0 bg-white z-10">
                        {s.full_name}
                      </td>
                      {/* Tombol Eksekusi Cepat (✓ | S | I | A) */}
                      <td className="border-r border-slate-300 px-1.5 py-1 text-center bg-teal-50/30">
                        <div className="inline-flex items-center gap-1">
                          {(["H", "S", "I", "A"] as const).map((code) => {
                            const label = code === "H" ? "✓" : code;
                            const isActive = activeSt === code;
                            const activeClass =
                              code === "H"
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : code === "S"
                                  ? "bg-amber-500 text-white border-amber-500"
                                  : code === "I"
                                    ? "bg-sky-600 text-white border-sky-600"
                                    : "bg-rose-600 text-white border-rose-600";
                            return (
                              <button
                                key={code}
                                type="button"
                                onClick={() => setStatus(s.id, activeDay, code)}
                                className={`w-6 h-6 rounded border text-[11px] font-bold transition ${
                                  isActive
                                    ? activeClass
                                    : "bg-white text-slate-600 border-slate-300 hover:bg-slate-100"
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      {/* Kolom Tanggal 1 - 31 */}
                      {dayList.map((d) => {
                        const st = row[d] || "";
                        return (
                          <td
                            key={d}
                            onClick={() =>
                              setStatus(s.id, d, st === "H" ? "" : "H")
                            }
                            className={`border-r border-slate-300 p-0 text-center cursor-pointer h-8 w-7 select-none ${
                              d === activeDay ? "bg-teal-50/60" : ""
                            }`}
                          >
                            {renderBadge(st)}
                          </td>
                        );
                      })}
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
