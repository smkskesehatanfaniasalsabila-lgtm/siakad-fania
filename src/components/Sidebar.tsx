"use client";
import { BookOpen } from "lucide-react";
import { School } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard,
  Users,
  GraduationCap,
  CalendarClock,
  ClipboardCheck,
  FileSpreadsheet,
  BriefcaseMedical,
  Settings,
  ScrollText } from "lucide-react";

const menuItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Data Siswa", href: "/siswa", icon: Users },
  { name: "Data Guru", href: "/guru", icon: GraduationCap },
  { name: "Rombel & Wali Kelas", href: "/rombel", icon: School },
  { name: "Mata Pelajaran", href: "/mapel", icon: BookOpen },
  { name: "Jadwal Blok", href: "/jadwal", icon: CalendarClock },
  { name: "Presensi & Jurnal", href: "/presensi", icon: ClipboardCheck },
  { name: "E-Rapor", href: "/nilai", icon: FileSpreadsheet },
  { name: "Transkrip & Ijazah", href: "/nilai/transkrip", icon: ScrollText },
  { name: "PKL / DUDIKA", href: "/pkl", icon: BriefcaseMedical },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="print:hidden hidden md:flex w-64 flex-col border-r border-slate-200 bg-white min-h-screen p-4">
      <div className="flex items-center gap-3 px-2 py-4 mb-4 border-b border-slate-100">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white font-bold shadow-sm">
          FS
        </div>
        <div>
          <h2 className="text-sm font-bold text-slate-900 leading-tight">
            FaniaSalsabila.OS
          </h2>
          <p className="text-[11px] text-slate-500">SIAKAD v1.0</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-teal-50 text-teal-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto pt-4 border-t border-slate-100">
        <Link
          href="/pengaturan"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        >
          <Settings className="h-4 w-4" />
          Pengaturan
        </Link>
      </div>
    </aside>
  );
}








