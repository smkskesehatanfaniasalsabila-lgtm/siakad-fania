import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "FaniaSalsabila.OS — SIAKAD",
  description: "Sistem Informasi Akademik SMKS Kesehatan Fania Salsabila",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="bg-slate-50 text-slate-800 antialiased">
        <AppShell sidebar={<Sidebar />}>
          <div className="overflow-x-hidden">{children}</div>
        </AppShell>
      </body>
    </html>
  );
}