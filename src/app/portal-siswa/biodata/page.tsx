"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Printer, User } from "lucide-react";
import { supabase } from "@/lib/supabase";
import PrintHeaderF4 from "@/components/PrintHeaderF4";
import PrintSignatureF4 from "@/components/PrintSignatureF4";
import ImageUploader from "@/components/ImageUploader";

export default function BiodataSiswaPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState("Peserta Didik");
  const [userEmail, setUserEmail] = useState("-");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [tahunAjaran, setTahunAjaran] = useState("2026/2027");
  const [semester, setSemester] = useState("Genap");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const load = async () => {
      const { data: cfg } = await supabase.from("app_settings").select("*").eq("id", 1).single();
      if (cfg) {
        setTahunAjaran(cfg.tahun_ajaran || "2026/2027");
        setSemester(cfg.semester || "Genap");
      }
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      if (user) {
        setUserId(user.id);
        setUserEmail(user.email || "-");
        const { data: profile } = await supabase
          .from("user_profiles")
          .select("full_name, avatar_url, student_id")
          .eq("id", user.id)
          .single();
        if (profile?.student_id) {
          const { data: st } = await supabase
            .from("md_students")
            .select("full_name, name, nama_lengkap")
            .eq("id", profile.student_id)
            .maybeSingle();
          const officialName = st?.full_name || st?.name || st?.nama_lengkap;
          if (officialName) {
            setUserName(String(officialName).trim());
          } else if (profile?.full_name) {
            setUserName(profile.full_name);
          }
        } else if (profile?.full_name) {
          setUserName(profile.full_name);
        }
        if (profile?.avatar_url) setAvatarUrl(profile.avatar_url);
      }
    };
    load();
  }, []);

  const handleAvatarUploaded = async (url: string) => {
    setAvatarUrl(url);
    if (userId) {
      const { error } = await supabase
        .from("user_profiles")
        .update({ avatar_url: url })
        .eq("id", userId);
      if (!error) {
        setMsg("Foto profil berhasil diperbarui.");
        setTimeout(() => setMsg(""), 3000);
      }
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      <PrintHeaderF4 title="BIODATA & PROFIL PESERTA DIDIK" subtitle={`TA ${tahunAjaran} • Semester ${semester}`} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <User className="h-6 w-6 text-emerald-600" />
            Biodata &amp; Profil
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Informasi identitas, foto profil, dan status keaktifan.</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] px-3.5 py-2 text-xs font-semibold text-white"
        >
          <Printer className="h-3.5 w-3.5" />
          Download PDF / Cetak F4
        </button>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-lg bg-[#e0f2ee] border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 print:hidden">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {msg}
        </div>
      )}

      <div className="bg-white rounded-xl border border-[#cfe0da] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-slate-100">
          <div className="print:hidden">
            <p className="text-xs font-bold text-slate-700 mb-2">Foto Profil Siswa</p>
            <ImageUploader
              folder="avatars"
              currentUrl={avatarUrl}
              onUploaded={handleAvatarUploaded}
              label="Ganti Foto Profil"
            />
          </div>
          {avatarUrl && (
            <img
              src={avatarUrl}
              alt="Foto Profil"
              className="hidden print:block h-24 w-20 object-cover rounded border border-slate-300"
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
            <p className="text-slate-500">Nama Lengkap</p>
            <p className="font-bold text-slate-900 mt-1 text-sm">{userName}</p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
            <p className="text-slate-500">Email Akun</p>
            <p className="font-bold text-slate-900 mt-1 text-sm">{userEmail}</p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
            <p className="text-slate-500">Tahun Ajaran Aktif</p>
            <p className="font-bold text-slate-900 mt-1 text-sm">TA {tahunAjaran} &bull; Semester {semester}</p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
            <p className="text-slate-500">Status Keaktifan</p>
            <p className="font-bold text-[#0f766e] mt-1 text-sm">Aktif</p>
          </div>
        </div>
      </div>

      <PrintSignatureF4 />
    </div>
  );
}
