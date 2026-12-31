"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import TopAcademicBar from "@/components/TopAcademicBar";
import { Loader2 } from "lucide-react";

export default function AppShell({
  children,
  sidebar,
}: {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const onUserUpdated = () => { window.dispatchEvent(new Event("storage")); }; window.addEventListener("siakad_user_updated", onUserUpdated);
    if (pathname === "/login") {
      setAuthorized(true);
      return;
    }

    try {
      const saved = localStorage.getItem("siakad_user");
      if (!saved) {
        setAuthorized(false);
        router.replace("/login");
        return;
      }
      setAuthorized(true);
    } catch {
      setAuthorized(false);
      router.replace("/login");
    }
  }, [pathname, router]);

  if (pathname === "/login") {
    return <main className="min-h-screen w-full">{children}</main>;
  }

  if (!authorized) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-50 gap-3 text-slate-600">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
        <p className="text-xs font-medium">Memeriksa sesi SIAKAD...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full">
      {sidebar}
      <div className="flex-1 flex flex-col min-w-0">
        <TopAcademicBar />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}


