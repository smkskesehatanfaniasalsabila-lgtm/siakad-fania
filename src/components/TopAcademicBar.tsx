"use client";

import { useEffect, useState } from "react";
import { LogOut, UserCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type SessionUser = {
  name: string;
  role: string;
  avatar_url?: string | null;
};

const DEFAULT_USER: SessionUser = {
  name: "Arvandi, S.Kep.",
  role: "admin",
  avatar_url: null,
};

export default function TopAcademicBar() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser>(DEFAULT_USER);
  const [tahunAjaran, setTahunAjaran] = useState("2026/2027");
  const [semester, setSemester] = useState("Genap");

  const loadUserFromStorageAndDb = async () => {
    let nextUser: SessionUser = { ...DEFAULT_USER };

    try {
      const raw = localStorage.getItem("siakad_user");
      if (raw) {
        const parsed = JSON.parse(raw);
        nextUser = {
          name: parsed?.name || parsed?.full_name || DEFAULT_USER.name,
          role: String(parsed?.role || DEFAULT_USER.role).toLowerCase(),
          avatar_url: parsed?.avatar_url ?? null,
        };
        setUser(nextUser);
      }
    } catch {}

    const { data: authData } = await supabase.auth.getUser();
    const authUser = authData?.user;
    if (!authUser) return;

    const { data: profile } = await supabase
      .from("user_profiles")
      .select("full_name, role, avatar_url, teacher_id")
      .eq("id", authUser.id)
      .single();

    if (profile) {
      nextUser = {
        name: profile.full_name || authUser.user_metadata?.full_name || nextUser.name,
        role: String(profile.role || nextUser.role).toLowerCase(),
        avatar_url: profile.avatar_url ?? nextUser.avatar_url ?? null,
      };
      setUser(nextUser);
      try {
        if (typeof profile !== "undefined" && profile?.teacher_id) {
          const { data: tRow } = await supabase
            .from("md_teachers")
            .select("full_name")
            .eq("id", profile.teacher_id)
            .single();
          if (tRow?.full_name) nextUser.name = tRow.full_name;
        }
        localStorage.setItem(
          "siakad_user",
          JSON.stringify({
            id: authUser.id,
            email: authUser.email,
            name: nextUser.name,
            role: nextUser.role,
            avatar_url: nextUser.avatar_url,
          })
        );
      } catch {}
    }
  };

  useEffect(() => {
    loadUserFromStorageAndDb();

    supabase
      .from("app_settings")
      .select("tahun_ajaran, semester")
      .eq("id", 1)
      .single()
      .then(({ data }) => {
        if (data?.tahun_ajaran) setTahunAjaran(data.tahun_ajaran);
        if (data?.semester) setSemester(data.semester);
      });

    const handleSync = () => {
      loadUserFromStorageAndDb();
    };

    window.addEventListener("storage", handleSync);
    window.addEventListener("siakad_user_updated", handleSync);

    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("siakad_user_updated", handleSync);
    };
  }, []);

  const handleLogout = async () => {
    try {
      localStorage.removeItem("siakad_user");
    } catch {}
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <header className="h-14 bg-white border-b border-[#cfe0da] px-4 lg:px-6 flex items-center justify-between gap-3 print:hidden">
      <div className="text-[11px] text-slate-400 truncate">
        Beranda <span className="mx-1">&rsaquo;</span> Akademik
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <span className="hidden sm:inline-flex items-center rounded-md border border-emerald-200 bg-[#e0f2ee] px-2.5 py-1 text-[11px] font-semibold text-[#0f766e]">
          TA {tahunAjaran} &bull; Semester {semester}
        </span>

        <button
          type="button"
          onClick={() => router.push("/profil")}
          className="flex items-center gap-2 text-left hover:bg-slate-50 rounded-lg px-2 py-1 transition-colors"
          title="Buka Profil & Keamanan Akun"
        >
          {user.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.name}
              className="h-7 w-7 rounded-full object-cover border border-[#cfe0da]"
            />
          ) : (
            <UserCircle className="h-7 w-7 text-slate-400" />
          )}
          <div className="leading-tight">
            <div className="text-xs font-semibold text-slate-800">{user.name}</div>
            <div className="text-[10px] text-slate-400">{user.role}</div>
          </div>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
          title="Keluar"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
