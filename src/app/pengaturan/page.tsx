"use client";

import { useEffect, useState } from "react";
import { Calendar, CheckCircle2, Save, Settings } from "lucide-react";
import { supabase } from "@/lib/supabase";

type AcademicConfig = {
  tahun_ajaran: string;
  semester: "Ganjil" | "Genap";
  kepala_sekolah: string;
  nip_kepala_sekolah: string;
  tanggal_rapor: string;
  tempat_cetak: string;
};

const DEFAULT_CONFIG: AcademicConfig = {
  tahun_ajaran: "2026/2027",
  semester: "Genap",
  kepala_sekolah: "Arvandi, S.Kep.",
  nip_kepala_sekolah: "-",
  tanggal_rapor: "2026-12-21",
  tempat_cetak: "Jambi",
};

export default function PengaturanPage() {
  const [config, setConfig] = useState<AcademicConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    const loadConfig = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("app_settings")
        .select("*")
        .eq("id", 1)
        .single();
      if (data) {
        setConfig({
          tahun_ajaran: data.tahun_ajaran || "2026/2027",
          semester: data.semester === "Ganjil" ? "Ganjil" : "Genap",
          kepala_sekolah: data.kepala_sekolah || "Arvandi, S.Kep.",
          nip_kepala_sekolah: data.nip_kepala_sekolah || "-",
          tanggal_rapor: data.tanggal_rapor || "2026-12-21",
          tempat_cetak: data.tempat_cetak || "Jambi",
        });
      }
      setLoading(false);
    };
    loadConfig();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase
      .from("app_settings")
      .upsert({ id: 1, ...config, updated_at: new Date().toISOString() });
    setSaving(false);
    if (!error) {
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 3000);
    } else {
      alert("Gagal menyimpan pengaturan: " + error.message);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Settings className="h-6 w-6 text-emerald-600" />
          Pengaturan Tahun Ajaran &amp; Semester
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Tersimpan di server Supabase dan berlaku untuk seluruh pengguna SIAKAD.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-xl border border-slate-200 p-6 space-y-5"
      >
        {loading ? (
          <p className="text-xs text-slate-400 py-6 text-center">Memuat pengaturan dari Supabase...</p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tahun Ajaran Aktif
                </label>
                <select
                  value={config.tahun_ajaran}
                  onChange={(e) => setConfig({ ...config, tahun_ajaran: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white"
                >
                  <option value="2025/2026">2025/2026</option>
                  <option value="2026/2027">2026/2027</option>
                  <option value="2027/2028">2027/2028</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Semester Aktif
                </label>
                <div className="flex gap-2">
                  {(["Ganjil", "Genap"] as const).map((sem) => (
                    <button
                      key={sem}
                      type="button"
                      onClick={() => setConfig({ ...config, semester: sem })}
                      className={`flex-1 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                        config.semester === sem
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      Semester {sem}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Kepala Sekolah
                </label>
                <input
                  type="text"
                  value={config.kepala_sekolah}
                  onChange={(e) => setConfig({ ...config, kepala_sekolah: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  NIP / NUPTK Kepala Sekolah
                </label>
                <input
                  type="text"
                  value={config.nip_kepala_sekolah}
                  onChange={(e) => setConfig({ ...config, nip_kepala_sekolah: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kota / Tempat Cetak
                </label>
                <input
                  type="text"
                  value={config.tempat_cetak}
                  onChange={(e) => setConfig({ ...config, tempat_cetak: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tanggal Bagi Rapor
                </label>
                <div className="relative">
                  <Calendar className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    value={config.tanggal_rapor}
                    onChange={(e) => setConfig({ ...config, tanggal_rapor: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <div className="text-xs text-slate-500">
                Periode aktif:{" "}
                <span className="font-semibold text-emerald-700">
                  TA {config.tahun_ajaran} • Semester {config.semester}
                </span>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Menyimpan..." : "Simpan Pengaturan"}
              </button>
            </div>
          </>
        )}

        {savedMsg && (
          <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Pengaturan berhasil disimpan ke server Supabase.
          </div>
        )}
      </form>
    </div>
  );
}
