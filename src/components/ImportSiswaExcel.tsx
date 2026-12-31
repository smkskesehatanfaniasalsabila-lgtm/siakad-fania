"use client";

import { useRef, useState } from "react";
import * as XLSX from "xlsx";
import { Download, Upload, Loader2 } from "lucide-react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type ImportSiswaExcelProps = {
  onSuccess?: () => void;
};

export default function ImportSiswaExcel({ onSuccess }: ImportSiswaExcelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);

  // 1. Download Template Excel siap pakai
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
      { wch: 28 },
      { wch: 15 },
      { wch: 15 },
      { wch: 10 },
      { wch: 12 },
      { wch: 26 },
      { wch: 18 },
      { wch: 24 },
      { wch: 12 },
      { wch: 16 },
      { wch: 24 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Template Siswa");
    XLSX.writeFile(workbook, "Template_Import_Siswa_Fania_Salsabila.xlsx");
  };

  // 2. Proses Upload & Import ke Supabase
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
        setLoading(false);
        return;
      }

      const payload = rows
        .filter((row) => {
          const nama = String(row["Nama Lengkap"] || row["Nama"] || "").trim();
          return nama !== "" && !nama.toLowerCase().startsWith("contoh:");
        })
        .map((row) => {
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

          return {
            full_name: String(row["Nama Lengkap"] || row["Nama"] || "").trim(),
            nisn: String(row["NISN"] || "").trim() || null,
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
          };
        });

      if (payload.length === 0) {
        alert("Tidak ada baris siswa valid yang ditemukan. Pastikan kolom 'Nama Lengkap' terisi.");
        setLoading(false);
        return;
      }

      // Insert per batch 100 baris agar stabil
      for (let i = 0; i < payload.length; i += 100) {
        const batch = payload.slice(i, i + 100);
        const { error } = await supabase.from("md_students").insert(batch);
        if (error) throw error;
      }

      alert(`Berhasil mengimpor ${payload.length} data siswa!`);
      onSuccess?.();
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
