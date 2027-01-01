"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Save, UserCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import ImageUploader from "@/components/ImageUploader";

export default function ProfilPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);
  const [msg, setMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    const load = async () => {
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      if (!user) return;
      setUserId(user.id);
      setEmail(user.email || "");

      const { data: profile } = await supabase
        .from("user_profiles")
        .select("full_name, role, avatar_url, teacher_id")
        .eq("id", user.id)
        .single();

      if (profile) {
        let displayName = profile.full_name || user.user_metadata?.full_name || "";
        if (profile.teacher_id) {
          const { data: teacher } = await supabase
            .from("md_teachers")
            .select("full_name")
            .eq("id", profile.teacher_id)
            .single();
          if (teacher?.full_name) {
            displayName = teacher.full_name;
          }
        }
        setFullName(displayName);
        syncLocalUser(displayName, profile.avatar_url || null);
        setRole(String(profile.role || "admin").toUpperCase());
        setAvatarUrl(profile.avatar_url || null);
      }
    };
    load();
  }, []);

  const syncLocalUser = (nextName: string, nextAvatar?: string | null) => {
    try {
      const raw = localStorage.getItem("siakad_user");
      const prev = raw ? JSON.parse(raw) : {};
      const updated = {
        ...prev,
        id: userId || prev.id,
        email: email || prev.email,
        name: nextName,
        role: (role || prev.role || "admin").toLowerCase(),
        avatar_url: nextAvatar !== undefined ? nextAvatar : prev.avatar_url,
      };
      localStorage.setItem("siakad_user", JSON.stringify(updated));
      window.dispatchEvent(new Event("siakad_user_updated"));
    } catch {}
  };

  const handleAvatarUploaded = async (url: string) => {
    setAvatarUrl(url);
    setErrMsg("");
    if (!userId) return;

    const { error } = await supabase
      .from("user_profiles")
      .update({ avatar_url: url })
      .eq("id", userId);

    if (error) {
      setErrMsg("Gagal menyimpan foto profil: " + error.message);
      return;
    }

    await supabase.auth.updateUser({ data: { avatar_url: url } });
    syncLocalUser(fullName, url);
    setMsg("Foto profil berhasil diperbarui.");
    setTimeout(() => setMsg(""), 3000);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setSavingProfile(true);
    setErrMsg("");
    setMsg("");

    const cleanName = fullName.trim();
    const { data, error } = await supabase
      .from("user_profiles")
      .update({ full_name: cleanName })
      .eq("id", userId)
      .select("id, full_name");

    if (error) {
      setSavingProfile(false);
      setErrMsg("Gagal menyimpan profil: " + error.message);
      return;
    }

    if (!data || data.length === 0) {
      setSavingProfile(false);
      setErrMsg("Update diblokir oleh kebijakan RLS atau baris profil tidak ditemukan.");
      return;
    }

    await supabase.auth.updateUser({ data: { full_name: cleanName } });
    syncLocalUser(cleanName, avatarUrl);
    setSavingProfile(false);
    setMsg("Nama profil berhasil disimpan dan disinkronkan.");
    setTimeout(() => setMsg(""), 3000);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg("");
    setMsg("");
    if (newPassword.length < 6) {
      setErrMsg("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }
    setSavingPass(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPass(false);
    if (error) {
      setErrMsg("Gagal mengganti kata sandi: " + error.message);
    } else {
      setNewPassword("");
      setConfirmPassword("");
      setMsg("Kata sandi berhasil diperbarui.");
      setTimeout(() => setMsg(""), 3000);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2 tabular-nums">
          <UserCircle className="h-6 w-6 text-emerald-600" />
          Profil &amp; Keamanan Akun
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Perbarui foto profil, nama tampilan, dan kata sandi akun Anda.
        </p>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-lg bg-[#e0f2ee] border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {msg}
        </div>
      )}
      {errMsg && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-medium text-rose-700">
          {errMsg}
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="bg-white rounded-xl border border-[#cfe0da] p-6 space-y-5">
        <div className="pb-4 border-b border-slate-100">
          <p className="text-xs font-bold text-slate-700 mb-2">Foto Profil</p>
          <ImageUploader
            folder="avatars"
            currentUrl={avatarUrl}
            onUploaded={handleAvatarUploaded}
            label="Ganti Foto Profil"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Nama Lengkap</label>
            <input
              disabled={role !== "ADMIN"}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={
                role !== "ADMIN"
                  ? "w-full rounded-lg border border-[#cfe0da] bg-slate-50 px-3 py-2 text-slate-500 cursor-not-allowed"
                  : "w-full rounded-lg border border-[#cfe0da] px-3 py-2"
              }
            />
            {role !== "ADMIN" && (
              <p className="mt-1 text-[11px] text-slate-400">
                Nama tersinkronisasi otomatis. Hubungi Admin jika terdapat perubahan.
              </p>
            )}
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Email Akun</label>
            <input
              disabled
              value={email}
              className="w-full rounded-lg border border-[#cfe0da] bg-slate-50 px-3 py-2 text-slate-500"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Peran / Role</label>
            <input
              disabled
              value={role}
              className="w-full rounded-lg border border-[#cfe0da] bg-slate-50 px-3 py-2 font-semibold text-[#0f766e]"
            />
          </div>
        </div>

        {role === "ADMIN" && (
        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
        >
          <Save className="h-3.5 w-3.5" />
          {savingProfile ? "Menyimpan..." : "Simpan Profil"}
        </button>
        )}
      </form>

      <form onSubmit={handleChangePassword} className="bg-white rounded-xl border border-[#cfe0da] p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-emerald-600" />
          Ganti Kata Sandi
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Kata Sandi Baru</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full rounded-lg border border-[#cfe0da] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Ulangi Kata Sandi Baru</label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ketik ulang kata sandi"
              className="w-full rounded-lg border border-[#cfe0da] px-3 py-2"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingPass}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
        >
          <KeyRound className="h-3.5 w-3.5" />
          {savingPass ? "Memproses..." : "Perbarui Kata Sandi"}
        </button>
      </form>
    </div>
  );
}
