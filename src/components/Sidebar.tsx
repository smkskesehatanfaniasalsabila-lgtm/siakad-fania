"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard,
  Users,
  UserCheck,
  Building2,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  Briefcase,
  Wallet,
  Settings,
  UserCircle,
  CreditCard,
  Award,
  Megaphone,
  Menu,
  X,  CalendarCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";

const ADMIN_MENUS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/pengumuman", label: "Pengumuman", icon: Megaphone },
  { href: "/siswa", label: "Data Siswa", icon: Users },
  { href: "/alumni", label: "Alumni & Kelulusan", icon: GraduationCap },
  { href: "/guru", label: "Data Guru", icon: UserCheck },
  { href: "/rombel", label: "Rombel & Wali Kelas", icon: Building2 },
  { href: "/mapel", label: "Mata Pelajaran", icon: BookOpen },
  { href: "/jadwal", label: "Jadwal Blok", icon: CalendarDays },
  { href: "/presensi", label: "Presensi & Jurnal", icon: ClipboardCheck },
  { href: "/nilai", label: "E-Rapor", icon: FileSpreadsheet },
  { href: "/nilai/transkrip", label: "Transkrip & Ijazah", icon: GraduationCap },
  { href: "/pkl", label: "PKL / DUDIKA", icon: Briefcase },
  { href: "/keuangan", label: "Keuangan & Tunggakan", icon: Wallet },
  { href: "/portal-siswa", label: "Portal Siswa", icon: UserCircle },
  { href: "/pengguna", label: "Manajemen Akun", icon: Users },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
  { href: "/profil", label: "Profil Saya", icon: UserCircle },
];

const GURU_MENUS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/pengumuman", label: "Pengumuman", icon: Megaphone },
  { href: "/siswa", label: "Data Siswa", icon: Users },
  { href: "/jadwal", label: "Jadwal Blok", icon: CalendarDays },
  { href: "/presensi", label: "Presensi & Jurnal", icon: ClipboardCheck },
  { href: "/nilai", label: "E-Rapor (Input Nilai)", icon: FileSpreadsheet },
  { href: "/pkl", label: "PKL / DUDIKA", icon: Briefcase },
  { href: "/profil", label: "Profil Saya", icon: UserCircle },
];

const SISWA_MENUS = [
  { href: "/portal-siswa", label: "Dashboard Siswa", icon: LayoutDashboard },
  { href: "/pengumuman", label: "Pengumuman", icon: Megaphone },
  { href: "/portal-siswa/nilai", label: "Nilai E-Rapor (KHS)", icon: Award },
  { href: "/portal-siswa/keuangan", label: "Keuangan & Tunggakan", icon: CreditCard },
  { href: "/portal-siswa/biodata", label: "Biodata & Profil", icon: UserCircle },
  { href: "/portal-siswa/presensi", label: "Presensi & Kehadiran", icon: CalendarCheck },
  { href: "/jadwal", label: "Jadwal Blok", icon: CalendarDays },
  { href: "/presensi", label: "Presensi & Kehadiran", icon: ClipboardCheck },
  { href: "/profil", label: "Ganti Password", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [role, setRole] = useState("ADMIN");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("siakad_user");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.role) setRole(String(parsed.role).toUpperCase());
      }
    } catch {}

    supabase
      .from("app_settings")
      .select("logo_url")
      .eq("id", 1)
      .single()
      .then(({ data }) => {
        if (data?.logo_url) {
          setLogoUrl(data.logo_url);
          let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
          if (!link) {
            link = document.createElement("link");
            link.rel = "icon";
            document.head.appendChild(link);
          }
          link.href = data.logo_url;
        }
      });
  }, []);

  if (pathname === "/login") return null;

  const menus =
    role === "SISWA"
      ? SISWA_MENUS
      : role === "GURU"
      ? GURU_MENUS
      : ADMIN_MENUS;

  const subtitle =
    role === "SISWA"
      ? "Portal Siswa v1.0"
      : role === "GURU"
      ? "Portal Guru v1.0"
      : "SIAKAD Admin v1.0";

  return (
    <>
      {/* Tombol Hamburger Khusus Layar HP */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed bottom-4 right-4 z-40 h-12 w-12 rounded-full bg-emerald-600 text-white shadow-lg flex items-center justify-center print:hidden"
        aria-label="Buka Menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Backdrop Gelap saat Drawer Terbuka di HP */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] print:hidden"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-60 shrink-0 bg-white border-r border-slate-200 min-h-screen flex flex-col transform transition-transform duration-200 print:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2.5 overflow-hidden">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Logo Sekolah"
                className="h-9 w-9 rounded-lg object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="h-9 w-9 rounded-lg bg-emerald-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                FS
              </div>
            )}
            <div className="leading-tight overflow-hidden">
              <div className="text-sm font-bold text-slate-900 truncate">FaniaSalsabila.OS</div>
              <div className="text-[10px] text-slate-400">{subtitle}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1 rounded-md text-slate-400 hover:bg-slate-100"
            aria-label="Tutup Menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {menus.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? "bg-emerald-50 text-emerald-700 font-semibold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
