"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, Eye, EyeOff, ShieldCheck, GraduationCap, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ADMIN" | "GURU" | "SISWA">("ADMIN");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Simpan sesi ringan untuk simulasi role & tampilan navbar
    localStorage.setItem(
      "siakad_user",
      JSON.stringify({
        name: role === "ADMIN" ? "Arvandi, S.Kep." : role === "GURU" ? "Guru / Wali Kelas" : "Peserta Didik",
        role,
        email: email || "admin@faniasalsabila.sch.id",
        period: "TA 2026/2027 • Semester Genap",
      })
    );

    setTimeout(() => {
      router.push("/");
    }, 500);
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Panel Kiri: Identitas Resmi Sekolah */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-teal-400/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center font-bold text-lg">
            FS
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">FaniaSalsabila.OS</h1>
            <p className="text-emerald-200 text-xs">Sistem Informasi Akademik Terpadu</p>
          </div>
        </div>

        <div className="relative z-10 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1.5 text-xs font-medium text-emerald-100">
            <ShieldCheck className="h-3.5 w-3.5" />
            Portal Resmi • NPSN: 10506165
          </div>
          <h2 className="text-3xl font-bold leading-snug">
            SMKS Kesehatan<br />Fania Salsabila Jambi
          </h2>
          <p className="text-emerald-100/80 text-sm max-w-md leading-relaxed">
            Akses terintegrasi pengelolaan Data Siswa, PTK, Jadwal Blok, Presensi &amp; Jurnal, E-Rapor, Transkrip &amp; Ijazah, serta PKL / DUDIKA.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-4 max-w-md">
            <div className="rounded-xl bg-white/10 border border-white/10 p-3">
              <p className="text-xl font-bold">520</p>
              <p className="text-[11px] text-emerald-200">Peserta Didik</p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 p-3">
              <p className="text-xl font-bold">35</p>
              <p className="text-[11px] text-emerald-200">Guru &amp; Tendik</p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 p-3">
              <p className="text-xl font-bold">27</p>
              <p className="text-[11px] text-emerald-200">Mitra DUDIKA</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-emerald-200/70">
          © 2026 SMKS Kesehatan Fania Salsabila • Tahun Ajaran 2026/2027
        </div>
      </div>

      {/* Panel Kanan: Form Login */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-700 font-semibold text-xs uppercase tracking-wider">
              <GraduationCap className="h-4 w-4" />
              Portal Akademik
            </div>
            <h3 className="text-2xl font-bold text-slate-900">Masuk ke SIAKAD</h3>
            <p className="text-sm text-slate-500">
              Silakan pilih peran dan masukkan kredensial Anda.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Pilih Role */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Masuk Sebagai</label>
              <div className="grid grid-cols-3 gap-2">
                {(["ADMIN", "GURU", "SISWA"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`py-2 rounded-lg text-xs font-semibold border transition-all ${
                      role === r
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {r === "ADMIN" ? "Admin / TU" : r === "GURU" ? "Guru" : "Siswa"}
                  </button>
                ))}
              </div>
            </div>

            {/* Email / Username */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Email / NISN / NUPTK</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@faniasalsabila.sch.id"
                  className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Kata Sandi</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-200 pl-9 pr-10 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm py-2.5 flex items-center justify-center gap-2 transition-colors"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Memverifikasi..." : "Masuk ke Sistem"}
            </button>
          </form>

          <p className="text-[11px] text-center text-slate-400 pt-2 border-t border-slate-100">
            TA 2026/2027 • Semester Genap • SMKS Kesehatan Fania Salsabila
          </p>
        </div>
      </div>
    </div>
  );
}
