"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, ChevronRight, LogOut, UserCircle2 } from "lucide-react";

const PAGE_LABELS: Record<string, string> = {
  "/": "Dashboard",
  "/siswa": "Data Siswa",
  "/guru": "Data Guru",
  "/jadwal": "Jadwal Blok",
  "/presensi": "Presensi & Jurnal",
  "/rapor": "E-Rapor",
  "/transkrip": "Transkrip & Ijazah",
  "/pkl": "PKL / DUDIKA",
};

export default function TopAcademicBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; role: string }>({
    name: "Arvandi, S.Kep.",
    role: "ADMIN",
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("siakad_user");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.name && parsed?.role) setUser({ name: parsed.name, role: parsed.role });
      }
    } catch {
      // Abaikan jika JSON tidak valid
    }
  }, [pathname]);

  if (pathname === "/login") return null;

  const currentLabel = PAGE_LABELS[pathname] || pathname.replace("/", "").toUpperCase() || "Dashboard";

  const handleLogout = () => {
    localStorage.removeItem("siakad_user");
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/90 backdrop-blur px-6 py-3 print:hidden">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-slate-500">
        <span className="font-medium text-slate-400">Beranda</span>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <span className="font-medium text-slate-400">Akademik</span>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <span className="font-semibold text-slate-800">{currentLabel}</span>
      </div>

      {/* Periode Aktif & Profil */}
      <div className="flex items-center gap-3">
        <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-semibold text-emerald-700">
          <CalendarDays className="h-3.5 w-3.5" />
          TA 2026/2027 • Semester Genap
        </div>

        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <UserCircle2 className="h-7 w-7 text-slate-400" />
          <div className="hidden md:block leading-tight">
            <p className="text-xs font-semibold text-slate-800">{user.name}</p>
            <p className="text-[10px] font-medium text-emerald-600">{user.role}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Keluar"
            className="ml-1 rounded-lg p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
