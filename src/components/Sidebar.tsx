"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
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
  X,
  CalendarCheck,
  ChevronDown,
  type LucideIcon,  ClipboardList } from "lucide-react";
import { supabase } from "@/lib/supabase";

type MenuItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

type MenuGroup = {
  id: string;
  label: string;
  items: MenuItem[];
};

const ADMIN_GROUPS: MenuGroup[] = [
  {
    id: "utama",
    label: "Utama",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
      { href: "/pengumuman", label: "Pengumuman", icon: Megaphone },
    ],
  },
  {
    id: "kesiswaan",
    label: "Kesiswaan & Kepegawaian",
    items: [
      { href: "/siswa", label: "Data Siswa", icon: Users },
      { href: "/alumni", label: "Alumni & Kelulusan", icon: GraduationCap },
      { href: "/guru", label: "Data Guru", icon: UserCheck },
      { href: "/rombel", label: "Rombel & Wali Kelas", icon: Building2 },
    ],
  },
  {
    id: "akademik",
    label: "Akademik & Penilaian",
    items: [
      { href: "/mapel", label: "Mata Pelajaran", icon: BookOpen },
      { href: "/jadwal", label: "Jadwal Blok", icon: CalendarDays },      { href: "/presensi", label: "Presensi Siswa", icon: ClipboardCheck },
      { href: "/jurnal", label: "Jurnal Mengajar", icon: BookOpen },
      { href: "/nilai-harian", label: "Nilai Harian", icon: ClipboardList },
      { href: "/nilai", label: "E-Rapor", icon: FileSpreadsheet },
      { href: "/nilai/transkrip", label: "Transkrip & Ijazah", icon: GraduationCap },
      { href: "/pkl", label: "PKL / DUDIKA", icon: Briefcase },
    ],
  },
  {
    id: "layanan",
    label: "Keuangan & Layanan",
    items: [
      { href: "/keuangan", label: "Keuangan & Tunggakan", icon: Wallet },
      { href: "/portal-siswa", label: "Portal Siswa", icon: UserCircle },
    ],
  },
  {
    id: "sistem",
    label: "Sistem & Akun",
    items: [
      { href: "/pengguna", label: "Manajemen Akun", icon: Users },
      { href: "/pengaturan", label: "Pengaturan", icon: Settings },
      { href: "/profil", label: "Profil Saya", icon: UserCircle },
    ],
  },
];

const GURU_GROUPS: MenuGroup[] = [
  {
    id: "utama",
    label: "Utama",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
      { href: "/pengumuman", label: "Pengumuman", icon: Megaphone },
    ],
  },
  {
    id: "akademik",
    label: "Akademik & Kelas",
    items: [
      { href: "/siswa", label: "Data Siswa", icon: Users },
      { href: "/jadwal", label: "Jadwal Blok", icon: CalendarDays },
      { href: "/presensi", label: "Presensi Siswa", icon: ClipboardCheck },
      { href: "/jurnal", label: "Jurnal Mengajar", icon: BookOpen },
      { href: "/nilai-harian", label: "Nilai Harian", icon: ClipboardList },
      { href: "/nilai", label: "E-Rapor (Input Nilai)", icon: FileSpreadsheet },
      { href: "/pkl", label: "PKL / DUDIKA", icon: Briefcase },
    ],
  },
  {
    id: "akun",
    label: "Akun",
    items: [{ href: "/profil", label: "Profil Saya", icon: UserCircle }],
  },
];

const SISWA_GROUPS: MenuGroup[] = [
  {
    id: "utama",
    label: "Portal Siswa",
    items: [
      { href: "/portal-siswa", label: "Dashboard Siswa", icon: LayoutDashboard },
      { href: "/pengumuman", label: "Pengumuman", icon: Megaphone },
    ],
  },
  {
    id: "akademik",
    label: "Akademik",
    items: [
      { href: "/portal-siswa/nilai", label: "Nilai E-Rapor (KHS)", icon: Award },
      { href: "/portal-siswa/presensi", label: "Presensi & Kehadiran", icon: CalendarCheck },
      { href: "/jadwal", label: "Jadwal Blok", icon: CalendarDays },
      { href: "/portal-siswa/guru", label: "Data Guru", icon: UserCheck },
      { href: "/presensi", label: "Presensi Siswa", icon: ClipboardCheck },
      { href: "/jurnal", label: "Jurnal Mengajar", icon: BookOpen },
      { href: "/nilai-harian", label: "Nilai Harian", icon: ClipboardList },
    ],
  },
  {
    id: "administrasi",
    label: "Administrasi & Akun",
    items: [
      { href: "/portal-siswa/keuangan", label: "Keuangan & Tunggakan", icon: CreditCard },
      { href: "/portal-siswa/biodata", label: "Biodata & Profil", icon: UserCircle },
      { href: "/profil", label: "Ganti Password", icon: Settings },
    ],
  },
];

const STORAGE_KEY = "siakad_sidebar_groups";

function isItemActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/nilai") return pathname === "/nilai";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function Sidebar() {
  const pathname = usePathname();
  const [role, setRole] = useState("ADMIN");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    utama: true,
    kesiswaan: true,
    akademik: true,
    layanan: false,
    sistem: false,
    administrasi: true,
    akun: true,
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem("siakad_user");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.role) setRole(String(parsed.role).toUpperCase());
      }
    } catch {}

    try {
      const savedGroups = localStorage.getItem(STORAGE_KEY);
      if (savedGroups) {
        const parsedGroups = JSON.parse(savedGroups);
        if (parsedGroups && typeof parsedGroups === "object") {
          setOpenGroups((prev) => ({ ...prev, ...parsedGroups }));
        }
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

  const groups = useMemo(() => {
    if (role === "SISWA") return SISWA_GROUPS;
    if (role === "GURU") return GURU_GROUPS;
    return ADMIN_GROUPS;
  }, [role]);

  useEffect(() => {
    const activeGroup = groups.find((g) => g.items.some((item) => isItemActive(pathname, item.href)));
    if (!activeGroup) return;
    setOpenGroups((prev) => {
      if (prev[activeGroup.id]) return prev;
      const next = { ...prev, [activeGroup.id]: true };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, [pathname, groups]);

  if (pathname === "/login") return null;

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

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
        className="lg:hidden fixed bottom-4 right-4 z-40 h-12 w-12 rounded-full bg-[#0f766e] text-white shadow-lg flex items-center justify-center print:hidden"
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
        className={`fixed lg:static inset-y-0 left-0 z-50 w-60 shrink-0 bg-white border-r border-[#cfe0da] min-h-screen flex flex-col transform transition-transform duration-200 print:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2.5 overflow-hidden">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Logo Sekolah"
                className="h-9 w-9 rounded-lg object-cover border border-[#cfe0da] shrink-0"
              />
            ) : (
              <div className="h-9 w-9 rounded-lg bg-[#0f766e] text-white font-bold text-sm flex items-center justify-center shrink-0">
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

        <nav className="flex-1 p-3 space-y-2 overflow-y-auto">
          {groups.map((group) => {
            const hasActive = group.items.some((item) => isItemActive(pathname, item.href));
            const isOpen = openGroups[group.id] ?? true;

            return (
              <div key={group.id} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isOpen}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors ${
                    hasActive ? "text-[#0f766e] bg-emerald-50/50" : "text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${isOpen ? "rotate-0" : "-rotate-90"}`}
                  />
                </button>

                {isOpen && (
                  <div className="space-y-0.5 pt-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isItemActive(pathname, item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                            active
                              ? "bg-[#e0f2ee] text-[#0f766e] font-semibold"
                              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}

