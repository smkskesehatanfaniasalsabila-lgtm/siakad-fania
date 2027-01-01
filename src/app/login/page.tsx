"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, User, UserPlus } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [roleTab, setRoleTab] = useState<"admin" | "guru" | "siswa">("siswa");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("app_settings")
      .select("logo_url")
      .eq("id", 1)
      .single()
      .then(({ data }) => {
        if (data?.logo_url) setLogoUrl(data.logo_url);
      });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const cleanEmail = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error || !data.user) {
        setErrorMsg("Email atau kata sandi salah.");
        return;
      }

      const { data: profile } = await supabase
        .from("user_profiles")
        .select("full_name, role, is_approved")
        .eq("id", data.user.id)
        .single();

      const rawRole = (profile?.role || "").trim().toLowerCase();
      if (!rawRole) {
        await supabase.auth.signOut();
        localStorage.removeItem("siakad_user");
        setErrorMsg("Profil peran akun tidak ditemukan. Hubungi Admin / TU sekolah.");
        return;
      }

      const roleLabel: Record<"admin" | "guru" | "siswa", string> = {
        admin: "Admin / TU",
        guru: "Guru",
        siswa: "Siswa",
      };

      if (rawRole !== roleTab) {
        await supabase.auth.signOut();
        localStorage.removeItem("siakad_user");
        const actualLabel = roleLabel[rawRole as "admin" | "guru" | "siswa"] || rawRole.toUpperCase();
        const selectedLabel = roleLabel[roleTab];
        setErrorMsg(
          `Akun ini terdaftar sebagai ${actualLabel}, bukan ${selectedLabel}. Silakan pilih tab peran yang sesuai.`
        );
        return;
      }

      const userRole = rawRole;
      const isApproved = profile?.is_approved ?? (userRole === "admin");

      if (!isApproved && userRole !== "admin") {
        await supabase.auth.signOut();
        localStorage.removeItem("siakad_user");
        setErrorMsg("Akun Anda masih menunggu konfirmasi Admin. Silakan hubungi TU / Admin sekolah.");
        return;
      }

      localStorage.setItem(
        "siakad_user",
        JSON.stringify({
          id: data.user.id,
          email: data.user.email,
          name: profile?.full_name || "Pengguna",
          role: userRole,
        })
      );

      if (userRole === "siswa") {
        router.push("/portal-siswa");
      } else {
        router.push("/");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (roleTab === "admin") {
      setErrorMsg("Pendaftaran mandiri hanya tersedia untuk Guru dan Siswa.");
      return;
    }
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const cleanEmail = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: fullName.trim(), role: roleTab },
        },
      });

      if (error) {
        setErrorMsg("Gagal mendaftar: " + error.message);
        return;
      }

      if (data.user) {
        await supabase.from("user_profiles").upsert({
          id: data.user.id,
          email: cleanEmail,
          full_name: fullName.trim(),
          role: roleTab,
          is_approved: false,
        });
      }

      await supabase.auth.signOut();
      setSuccessMsg(
        `Pendaftaran ${roleTab.toUpperCase()} berhasil! Silakan tunggu konfirmasi dari Admin sebelum login.`
      );
      setFullName("");
      setPassword("");
      setMode("login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Panel Kiri */}
      <div className="relative hidden lg:flex lg:w-[44%] xl:w-[42%] bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-950 text-white p-8 xl:p-10 flex-col justify-between overflow-hidden">
        <img
          src="/gedung-smk.jpg"
          alt="Gedung SMKS Kesehatan Fania Salsabila Jambi"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-70 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/80 via-emerald-900/35 to-emerald-950/45 pointer-events-none" />
        <div className="relative z-10 flex items-center gap-3">
          {logoUrl ? (
            <img src={logoUrl} alt="Logo Sekolah" className="h-10 w-10 rounded-xl object-cover bg-white p-0.5 shrink-0" />
          ) : (
            <div className="h-10 w-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center font-bold text-sm">
              FS
            </div>
          )}
          <div>
            <div className="font-bold text-sm">FaniaSalsabila.OS</div>
            <div className="text-[11px] text-emerald-200">Sistem Informasi Akademik Terpadu</div>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[11px] font-medium text-emerald-100">
            Portal Resmi &bull; NPSN: 10506165
          </span>
          <h1 className="text-3xl xl:text-4xl font-bold leading-tight drop-shadow-sm">
            SMKS Kesehatan
            <br />
            Fania Salsabila Jambi
          </h1>
          <p className="text-sm text-emerald-100/90 max-w-md">
            Akses terintegrasi pengelolaan Data Siswa, PTK, Jadwal Blok, Presensi &amp; Jurnal, E-Rapor,
            Transkrip &amp; Ijazah, Keuangan, serta PKL / DUDIKA.
          </p>
          <div className="grid grid-cols-3 gap-3 max-w-md pt-2">
            <div className="rounded-xl bg-slate-950/35 backdrop-blur-sm border border-white/15 p-3">
              <div className="text-2xl font-bold">520</div>
              <div className="text-[11px] text-emerald-100">Peserta Didik</div>
            </div>
            <div className="rounded-xl bg-slate-950/35 backdrop-blur-sm border border-white/15 p-3">
              <div className="text-2xl font-bold">35</div>
              <div className="text-[11px] text-emerald-100">Guru &amp; Tendik</div>
            </div>
            <div className="rounded-xl bg-slate-950/35 backdrop-blur-sm border border-white/15 p-3">
              <div className="text-2xl font-bold">27</div>
              <div className="text-[11px] text-emerald-100">Mitra DUDIKA</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-[11px] text-emerald-200/80">
          &copy; 2026 SMKS Kesehatan Fania Salsabila &bull; Tahun Ajaran 2026/2027
        </div>
      </div>

      {/* Panel Kanan Form Login / Daftar */}
      <div className="flex-1 flex items-center justify-center px-6 py-8 lg:px-10">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Portal Akademik</p>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">
              {mode === "login" ? "Masuk ke SIAKAD" : "Daftar Akun Baru"}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {mode === "login"
                ? "Silakan pilih peran dan masukkan kredensial Anda."
                : "Daftar menggunakan email pribadi, lalu tunggu konfirmasi Admin."}
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800 font-medium">
              {successMsg}
            </div>
          )}

          <form onSubmit={mode === "login" ? handleLogin : handleRegister} className="space-y-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                {mode === "login" ? "Masuk Sebagai" : "Daftar Sebagai"}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(mode === "login"
                  ? (["admin", "guru", "siswa"] as const)
                  : (["guru", "siswa"] as const)
                ).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleTab(r)}
                    className={`py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      roleTab === r
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {r === "admin" ? "Admin / TU" : r === "guru" ? "Guru" : "Siswa"}
                  </button>
                ))}
              </div>
            </div>

            {mode === "register" && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Nama Lengkap</label>
                <div className="relative">
                  <User className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Sesuai data sekolah / ijazah"
                    className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email Pribadi</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@gmail.com"
                  className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Kata Sandi</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-lg border border-slate-200 pl-9 pr-9 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold py-2.5 flex items-center justify-center gap-2"
            >
              {mode === "register" && <UserPlus className="h-4 w-4" />}
              {loading ? "Memproses..." : mode === "login" ? "Masuk ke Sistem" : "Daftar Sekarang"}
            </button>
          </form>

          <div className="text-center pt-2 border-t border-slate-100">
            {mode === "login" ? (
              <p className="text-xs text-slate-500">
                Belum punya akun Guru / Siswa?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    if (roleTab === "admin") setRoleTab("siswa");
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className="font-semibold text-emerald-700 hover:underline"
                >
                  Daftar di sini
                </button>
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Sudah punya akun?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className="font-semibold text-emerald-700 hover:underline"
                >
                  Kembali ke Login
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

