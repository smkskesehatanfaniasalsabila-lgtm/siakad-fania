"use client";

import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  FileDown,
  Save,
  Search,
  ClipboardList,
  CheckCircle2,
} from "lucide-react";

interface StudentRow {
  id: string;
  full_name: string;
  nis?: string | null;
  rombel_name?: string | null;
}

interface ScoreMap {
  [studentId: string]: {
    scores: Record<number, string>; // 1..15
    asts: string;
    sas: string;
  };
}

const SLOTS = Array.from({ length: 15 }, (_, i) => i + 1);

function calcRNS(scores: Record<number, string>): string {
  const nums = SLOTS.map((i) => parseFloat(scores[i] || "")).filter(
    (n) => !isNaN(n) && n >= 0
  );
  if (nums.length === 0) return "";
  const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
  return Number.isInteger(avg) ? String(avg) : avg.toFixed(1);
}

export default function NilaiHarianPage() {
  const [rombelOptions, setRombelOptions] = useState<string[]>([]);
  const [subjectOptions, setSubjectOptions] = useState<string[]>([]);
  const [selectedRombel, setSelectedRombel] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [semester, setSemester] = useState<"GANJIL" | "GENAP">("GANJIL");
  const [search, setSearch] = useState("");

  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [scoresMap, setScoresMap] = useState<ScoreMap>({});
  const [teacherName, setTeacherName] = useState("");
  const [wakaName] = useState("Zulfahmi, S.Pd.");

  const storageKey = useMemo(
    () => `nilai_harian_${selectedRombel}_${selectedSubject}_${semester}`,
    [selectedRombel, selectedSubject, semester]
  );

  // Load master kelas, mapel, dan nama guru login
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
      const [rombelRes, subjectRes] = await Promise.all([
        supabase
          .from("md_rombels")
          .select("name")
          .order("name", { ascending: true }),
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
        if (rNames.length > 0) setSelectedRombel(rNames[0]);
      }

      if (subjectRes.data && subjectRes.data.length > 0) {
        const sNames = Array.from(
          new Set(
            subjectRes.data
              .map((s: any) =>
                String(s.name || s.subject_name || s.nama_mapel || "").trim()
              )
              .filter(Boolean)
          )
        ).sort((a, b) => a.localeCompare(b, "id"));
        setSubjectOptions(sNames);
        if (sNames.length > 0) setSelectedSubject(sNames[0]);
      }
    };

    loadMaster();
  }, []);

  // Load siswa sesuai kelas terpilih + nilai tersimpan
  useEffect(() => {
    if (!selectedRombel) return;

    const loadStudentsAndScores = async () => {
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
          nis: s.nis || s.nisn || "",
          rombel_name: String(
            s.rombel_name || s.rombel || s.class_name || selectedRombel
          ),
        }))
        .sort((a, b) => a.full_name.localeCompare(b.full_name, "id"));

      setStudents(filtered);

      // Load dari Supabase jika tabel tersedia, fallback ke localStorage
      const nextMap: ScoreMap = {};
      try {
        const savedLocal = localStorage.getItem(storageKey);
        if (savedLocal) {
          Object.assign(nextMap, JSON.parse(savedLocal));
        }
      } catch {}

      setScoresMap(nextMap);
      setLoading(false);
    };

    loadStudentsAndScores();
  }, [selectedRombel, storageKey]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        (s.nis || "").toLowerCase().includes(q)
    );
  }, [students, search]);

  const updateCell = (
    studentId: string,
    field: number | "asts" | "sas",
    value: string
  ) => {
    setScoresMap((prev) => {
      const current = prev[studentId] || { scores: {}, asts: "", sas: "" };
      if (field === "asts") {
        return { ...prev, [studentId]: { ...current, asts: value } };
      }
      if (field === "sas") {
        return { ...prev, [studentId]: { ...current, sas: value } };
      }
      return {
        ...prev,
        [studentId]: {
          ...current,
          scores: { ...current.scores, [field]: value },
        },
      };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      localStorage.setItem(storageKey, JSON.stringify(scoresMap));
      setSavedNotice("Data nilai harian berhasil disimpan!");
      setTimeout(() => setSavedNotice(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleExportDoc = () => {
    const todayStr = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const rowsHtml = filteredStudents
      .map((s, idx) => {
        const row = scoresMap[s.id] || { scores: {}, asts: "", sas: "" };
        const rns = calcRNS(row.scores);
        const slotCells = SLOTS.map(
          (n) =>
            `<td style="border:1px solid #000;padding:3px;text-align:center;font-size:8.5pt;">${row.scores[n] || ""}</td>`
        ).join("");
        return `
          <tr>
            <td style="border:1px solid #000;padding:4px;text-align:center;">${idx + 1}</td>
            <td style="border:1px solid #000;padding:4px;white-space:nowrap;">${s.full_name}</td>
            ${slotCells}
            <td style="border:1px solid #000;padding:4px;text-align:center;font-weight:bold;">${rns}</td>
            <td style="border:1px solid #000;padding:4px;text-align:center;">${row.asts || ""}</td>
            <td style="border:1px solid #000;padding:4px;text-align:center;">${row.sas || ""}</td>
          </tr>
        `;
      })
      .join("");

    const slotHeaders = SLOTS.map(
      (n) => `<th style="border:1px solid #000;padding:3px;width:24px;">${n}</th>`
    ).join("");

    const docHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:w="urn:schemas-microsoft-com:office:word"
            xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"><title>Daftar Nilai Harian</title></head>
      <body style="font-family:Arial,sans-serif;font-size:9.5pt;">
        <h2 style="text-align:center;text-decoration:underline;margin-bottom:4px;">DAFTAR NILAI SUMATIF HARIAN</h2>
        <p style="text-align:center;margin-top:0;font-size:9pt;">
          Kelas: <b>${selectedRombel}</b> &nbsp;|&nbsp;
          Mata Pelajaran: <b>${selectedSubject || "-"}</b> &nbsp;|&nbsp;
          Semester: <b>${semester}</b>
        </p>
        <table style="width:100%;border-collapse:collapse;font-size:9pt;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th rowspan="2" style="border:1px solid #000;padding:4px;width:30px;">No.</th>
              <th rowspan="2" style="border:1px solid #000;padding:4px;text-align:left;">NAMA</th>
              <th colspan="15" style="border:1px solid #000;padding:4px;">NILAI SUMATIF HARIAN (1 - 15)</th>
              <th rowspan="2" style="border:1px solid #000;padding:4px;width:38px;">RNS</th>
              <th rowspan="2" style="border:1px solid #000;padding:4px;width:38px;">ASTS</th>
              <th rowspan="2" style="border:1px solid #000;padding:4px;width:38px;">SAS</th>
            </tr>
            <tr style="background:#f1f5f9;">${slotHeaders}</tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <table style="width:100%;margin-top:36px;font-size:9.5pt;">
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
    a.download = `Nilai-Harian-${selectedRombel}-${semester}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="bg-white rounded-2xl border border-[#cfe0da] p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-3.5 py-2 text-xs font-semibold text-white">
            <ClipboardList className="h-4 w-4" />
            Daftar Nilai (Sumatif &amp; LHBS)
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

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#cfe0da] p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-4">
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
              Mata Pelajaran
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
            >
              {subjectOptions.length === 0 ? (
                <option value="">Memuat mapel...</option>
              ) : (
                subjectOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-4">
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
              Semester
            </label>
            <select
              value={semester}
              onChange={(e) =>
                setSemester(e.target.value as "GANJIL" | "GENAP")
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
            >
              <option value="GANJIL">GANJIL</option>
              <option value="GENAP">GENAP</option>
            </select>
          </div>
        </div>

        {/* Tabel Nilai Sumatif Harian (1 - 15) + RNS + ASTS + SAS */}
        <div className="overflow-x-auto rounded-xl border border-slate-400">
          <table className="w-full border-collapse text-xs">
            <thead className="bg-slate-100 text-slate-800">
              <tr>
                <th
                  rowSpan={2}
                  className="border-b border-r border-slate-300 px-2 py-2.5 w-10 text-center"
                >
                  No.
                </th>
                <th
                  rowSpan={2}
                  className="border-b border-r border-slate-300 px-3 py-2.5 min-w-[200px] text-left sticky left-0 bg-slate-50 z-10"
                >
                  NAMA
                </th>
                <th
                  colSpan={15}
                  className="border-b border-r border-slate-300 px-2 py-1.5 text-center font-bold"
                >
                  NILAI SUMATIF HARIAN (1 - 15)
                </th>
                <th
                  rowSpan={2}
                  className="border-b border-r border-slate-300 px-2 py-2.5 w-14 text-center font-bold bg-teal-50/60 text-teal-800"
                >
                  RNS
                </th>
                <th
                  rowSpan={2}
                  className="border-b border-r border-slate-300 px-2 py-2.5 w-14 text-center font-bold"
                >
                  ASTS
                </th>
                <th
                  rowSpan={2}
                  className="border-b border-slate-300 px-2 py-2.5 w-14 text-center font-bold"
                >
                  SAS
                </th>
              </tr>
              <tr>
                {SLOTS.map((n) => (
                  <th
                    key={n}
                    className="border-b border-r border-slate-300 px-1 py-1.5 w-10 text-center font-semibold text-[11px]"
                  >
                    {n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {loading ? (
                <tr>
                  <td
                    colSpan={20}
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    Memuat data siswa kelas {selectedRombel}...
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={20}
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    Tidak ada siswa pada kelas <b>{selectedRombel}</b>.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s, idx) => {
                  const row = scoresMap[s.id] || {
                    scores: {},
                    asts: "",
                    sas: "",
                  };
                  const rns = calcRNS(row.scores);
                  return (
                    <tr key={s.id} className="hover:bg-teal-50/20">
                      <td className="border-r border-slate-300 px-2 py-1.5 text-center text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="border-r border-slate-300 px-3 py-1.5 font-semibold text-slate-800 sticky left-0 bg-white z-10">
                        {s.full_name}
                      </td>
                      {SLOTS.map((n) => (
                        <td
                          key={n}
                          className="border-r border-slate-300 p-0 text-center"
                        >
                          <input
                            type="text"
                            inputMode="numeric"
                            value={row.scores[n] || ""}
                            onChange={(e) =>
                              updateCell(s.id, n, e.target.value)
                            }
                            className="w-10 h-8 text-center text-xs focus:bg-teal-50 focus:outline-none"
                          />
                        </td>
                      ))}
                      <td className="border-r border-slate-300 px-1 py-1.5 text-center font-bold text-teal-800 bg-teal-50/40">
                        {rns}
                      </td>
                      <td className="border-r border-slate-300 p-0 text-center">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={row.asts}
                          onChange={(e) =>
                            updateCell(s.id, "asts", e.target.value)
                          }
                          className="w-14 h-8 text-center text-xs focus:bg-teal-50 focus:outline-none"
                        />
                      </td>
                      <td className="p-0 text-center">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={row.sas}
                          onChange={(e) =>
                            updateCell(s.id, "sas", e.target.value)
                          }
                          className="w-14 h-8 text-center text-xs focus:bg-teal-50 focus:outline-none"
                        />
                      </td>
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

