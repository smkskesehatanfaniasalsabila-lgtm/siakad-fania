"use client";

import { useRef, useState } from "react";
import * as XLSX from "xlsx";
import { Download, Upload, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";


type ImportSiswaExcelProps = {
  onSuccess?: () => void;
};

type StudentPayload = {
  full_name: string;
  nisn: string | null;
  nipd: string | null;
  gender: string;
  rombel_name: string | null;
  major_name: string | null;
  birth_place: string | null;
  birth_date: string | null;
  religion: string | null;
  phone: string | null;
  email: string | null;
  status: string;
};

export default function ImportSiswaExcel({ onSuccess }: ImportSiswaExcelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [updateExisting, setUpdateExisting] = useState(true);

  const handleDownloadTemplate = () => {
    const templateData = [
      {
        "Nama Lengkap": "Contoh: AAN SUTADI",
        NISN: "0115009318",
        NIPD: "30141626608",
        "JK (L/P)": "L",
        Rombel: "X KEP-A",
        Jurusan: "Layanan Kesehatan",
        "Tempat Lahir": "Jambi",
        "Tanggal Lahir (YYYY-MM-DD)": "2011-05-08",
        Agama: "Islam",
        "No HP": "081234567890",
        Email: "",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    worksheet["!cols"] = [
      { wch: 28 }, { wch: 15 }, { wch: 15 }, { wch: 10 }, { wch: 12 },
      { wch: 26 }, { wch: 18 }, { wch: 24 }, { wch: 12 }, { wch: 16 }, { wch: 24 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Template Siswa");
    XLSX.writeFile(workbook, "Template_Import_Siswa_Fania_Salsabila.xlsx");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
        raw: false,
        defval: "",
      });

      if (rows.length === 0) {
        alert("File Excel kosong!");
        return;
      }

      const seenInFile = new Set<string>();
      let skippedFileDuplicate = 0;

      const parsed: StudentPayload[] = [];
      for (const row of rows) {
        const nama = String(row["Nama Lengkap"] || row["Nama"] || "").trim();
        if (!nama || nama.toLowerCase().startsWith("contoh:")) continue;

        const nisn = String(row["NISN"] || "").trim() || null;
        if (nisn) {
          if (seenInFile.has(nisn)) {
            skippedFileDuplicate++;
            continue;
          }
          seenInFile.add(nisn);
        }

        const rombel = String(row["Rombel"] || row["Rombel Saat Ini"] || "").trim();
        let major = String(row["Jurusan"] || "").trim();
        if (!major && rombel) {
          const r = rombel.toUpperCase();
          if (r.includes("AK") || r.includes("TLM")) major = "Teknik Laboratorium Medik";
          else if (r.includes("FAR")) major = "Teknologi Farmasi";
          else if (r.includes("KEP")) major = "Layanan Kesehatan";
        }

        const rawDate = String(
          row["Tanggal Lahir (YYYY-MM-DD)"] || row["Tanggal Lahir"] || ""
        ).trim();
        const validDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : null;

        parsed.push({
          full_name: nama,
          nisn,
          nipd: String(row["NIPD"] || "").trim() || null,
          gender: String(row["JK (L/P)"] || row["JK"] || "P").trim().toUpperCase(),
          rombel_name: rombel || null,
          major_name: major || null,
          birth_place: String(row["Tempat Lahir"] || "").trim() || null,
          birth_date: validDate,
          religion: String(row["Agama"] || "Islam").trim() || null,
          phone: String(row["No HP"] || row["HP"] || "").trim() || null,
          email: String(row["Email"] || row["E-Mail"] || "").trim() || null,
          status: "AKTIF",
        });
      }

      if (parsed.length === 0) {
        alert("Tidak ada baris siswa valid yang ditemukan.");
        return;
      }

      // Ambil NISN yang sudah ada di DB
      const existingNisn = new Set<string>();
      const nisnList = parsed.map((p) => p.nisn).filter((n): n is string => Boolean(n));

      for (let i = 0; i < nisnList.length; i += 200) {
        const chunk = nisnList.slice(i, i + 200);
        const { data: existingRows, error: fetchErr } = await supabase
          .from("md_students")
          .select("nisn")
          .in("nisn", chunk);

        if (fetchErr) throw fetchErr;
        for (const r of existingRows || []) {
          if (r.nisn) existingNisn.add(String(r.nisn).trim());
        }
      }

      let skippedExistingDb = 0;
      const newStudents: StudentPayload[] = [];
      const existingStudents: StudentPayload[] = [];

      for (const student of parsed) {
        if (student.nisn && existingNisn.has(student.nisn)) {
          if (updateExisting) {
            existingStudents.push(student);
          } else {
            skippedExistingDb++;
          }
        } else {
          newStudents.push(student);
        }
      }

      if (newStudents.length === 0 && existingStudents.length === 0) {
        alert(
          `Tidak ada siswa baru untuk diimpor.\nSudah ada di DB (NISN sama): ${skippedExistingDb}\nDuplikat di file: ${skippedFileDuplicate}`
        );
        return;
      }

      let insertedCount = 0;
      let updatedCount = 0;
      const failedRows: string[] = [];

      for (let i = 0; i < newStudents.length; i += 50) {
        const batch = newStudents.slice(i, i + 50);
        const { error } = await supabase.from("md_students").insert(batch);

        if (!error) {
          insertedCount += batch.length;
          continue;
        }

        for (const student of batch) {
          const { error: rowErr } = await supabase.from("md_students").insert([student]);
          if (rowErr) {
            failedRows.push(`${student.full_name} (${student.nisn || "-"}): ${rowErr.message}`);
          } else {
            insertedCount++;
          }
        }
      }

      for (const student of existingStudents) {
        if (!student.nisn) continue;
        const patch: Partial<StudentPayload> = {
          full_name: student.full_name,
          gender: student.gender,
          status: student.status,
        };
        if (student.rombel_name) patch.rombel_name = student.rombel_name;
        if (student.major_name) patch.major_name = student.major_name;
        if (student.nipd) patch.nipd = student.nipd;
        if (student.birth_place) patch.birth_place = student.birth_place;
        if (student.birth_date) patch.birth_date = student.birth_date;
        if (student.religion) patch.religion = student.religion;
        if (student.phone) patch.phone = student.phone;
        if (student.email) patch.email = student.email;

        const { error: updErr } = await supabase
          .from("md_students")
          .update(patch)
          .eq("nisn", student.nisn);

        if (updErr) {
          failedRows.push(`Update ${student.full_name} (${student.nisn}): ${updErr.message}`);
        } else {
          updatedCount++;
        }
      }

      if (failedRows.length > 0) {
        console.error("Baris gagal import/update:", failedRows);
      }

      alert(
        `Selesai import.\nBerhasil (NISN baru): ${insertedCount}\nDiperbarui (NISN lama): ${updatedCount}\nDilewati (sudah ada di DB): ${skippedExistingDb}\nDuplikat di file: ${skippedFileDuplicate}\nGagal: ${failedRows.length}` +
          (failedRows.length ? `\nContoh error: ${failedRows[0]}` : "")
      );

      if (insertedCount > 0 || updatedCount > 0) onSuccess?.();
    } catch (err: unknown) {
      console.error("Import Excel error:", err);
      const e = err as { message?: string; details?: string; code?: string };
      const msg =
        err instanceof Error
          ? err.message
          : [e?.code, e?.message, e?.details].filter(Boolean).join(" | ") ||
            "Terjadi kesalahan saat import.";
      alert(`Gagal import Excel: ${msg}`);
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleDownloadTemplate}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors print:hidden"
      >
        <Download className="h-3.5 w-3.5" />
        Format Excel
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleFileChange}
        className="hidden"
      />
      <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={updateExisting}
          onChange={(e) => setUpdateExisting(e.target.checked)}
          className="rounded border-slate-300"
        />
        Update data lama jika NISN sudah ada
      </label>

      <button
        type="button"
        disabled={loading}
        onClick={() => fileInputRef.current?.click()}
        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors print:hidden"
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Upload className="h-3.5 w-3.5" />
        )}
        {loading ? "Mengimpor..." : "Import Excel"}
      </button>
    </div>
  );
}
