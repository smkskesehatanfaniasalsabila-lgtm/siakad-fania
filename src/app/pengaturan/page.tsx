"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Save, Settings } from "lucide-react";
import { supabase } from "@/lib/supabase";
import ImageUploader from "@/components/ImageUploader";

export default function PengaturanPage() {
  const [tahunAjaran, setTahunAjaran] = useState("2026/2027");
  const [semester, setSemester] = useState("Genap");
  const [kepalaSekolah, setKepalaSekolah] = useState("Arvandi, S.Kep.");
  const [nipKepsek, setNipKepsek] = useState("-");
  const [tanggalRapor, setTanggalRapor] = useState("2026-12-21");
  const [tempatCetak, setTempatCetak] = useState("Jambi");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    supabase
      .from("app_settings")
      .select("*")
      .eq("id", 1)
      .single()
      .then(({ data }) => {
        if (data) {
          setTahunAjaran(data.tahun_ajaran || "2026/2027");
          setSemester(data.semester || "Genap");
          setKepalaSekolah(data.kepala_sekolah || "");
          setNipKepsek(data.nip_kepala_sekolah || "-");
          setTanggalRapor(data.tanggal_rapor || "2026-12-21");
          setTempatCetak(data.tempat_cetak || "Jambi");
          setLogoUrl(data.logo_url || null);
        }
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    const { error } = await supabase.from("app_settings").upsert({
      id: 1,
      tahun_ajaran: tahunAjaran,
      semester,
      kepala_sekolah: kepalaSekolah,
      nip_kepala_sekolah: nipKepsek,
      tanggal_rapor: tanggalRapor,
      tempat_cetak: tempatCetak,
      logo_url: logoUrl,
      updated_at: new Date().toISOString(),
    });
    setSaving(false);
    if (error) {
      alert("Gagal menyimpan: " + error.message);
    } else {
      setMsg("Pengaturan & Logo sekolah berhasil disimpan. Refresh halaman untuk melihat perubahan logo di Sidebar.");
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2 tabular-nums">
          <Settings className="h-6 w-6 text-emerald-600" />
          Pengaturan Sekolah &amp; Logo
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Atur identitas sekolah, logo resmi, tahun ajaran aktif, dan informasi cetak rapor.
        </p>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          {msg}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white rounded-xl border border-[#e2e8e5] p-6 space-y-5">
        <div className="space-y-2 pb-4 border-b border-slate-100">
          <label className="block text-xs font-bold text-slate-700">Logo Resmi Sekolah</label>
          <p className="text-[11px] text-slate-500">Format PNG/JPG/WEBP, maksimal 2 MB.</p>
          <ImageUploader
            folder="logo"
            currentUrl={logoUrl}
            onUploaded={(url) => setLogoUrl(url)}
            label="Upload Logo Sekolah"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Tahun Ajaran Aktif</label>
            <input
              value={tahunAjaran}
              onChange={(e) => setTahunAjaran(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8e5] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Semester Aktif</label>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8e5] px-3 py-2 bg-white"
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Kepala Sekolah</label>
            <input
              value={kepalaSekolah}
              onChange={(e) => setKepalaSekolah(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8e5] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">NIP Kepala Sekolah</label>
            <input
              value={nipKepsek}
              onChange={(e) => setNipKepsek(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8e5] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Tanggal Rapor / Cetak</label>
            <input
              type="date"
              value={tanggalRapor}
              onChange={(e) => setTanggalRapor(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8e5] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Tempat Cetak</label>
            <input
              value={tempatCetak}
              onChange={(e) => setTempatCetak(e.target.value)}
              className="w-full rounded-lg border border-[#e2e8e5] px-3 py-2"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Menyimpan..." : "Simpan Pengaturan"}
          </button>
        </div>
      </form>
    </div>
  );
}
