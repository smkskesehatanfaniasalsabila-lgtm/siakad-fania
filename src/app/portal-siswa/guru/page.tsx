"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, UserCheck, BookOpen, ShieldCheck, Phone } from "lucide-react";
import { supabase } from "@/lib/supabase";

type GuruRow = Record<string, unknown>;

function pickText(row: GuruRow, keys: string[], fallback = "-") {
  for (const k of keys) {
    const val = row?.[k];
    if (val !== null && val !== undefined && String(val).trim() !== "") {
      return String(val).trim();
    }
  }
  return fallback;
}

function toWaNumber(raw: string) {
  const digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return "";
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  return digits;
}

export default function PortalSiswaGuruPage() {
  const [rows, setRows] = useState<GuruRow[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setErrorMsg(null);

      const { data, error } = await supabase
        .from("md_teachers")
        .select("*")
        .order("full_name", { ascending: true });

      if (error) {
        setErrorMsg("Gagal memuat data guru tersinkron.");
        setRows([]);
      } else {
        setRows(Array.isArray(data) ? data : []);
      }
      setLoading(false);
    };

    load();
  }, []);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...rows].sort((a, b) => {
      const nameA = pickText(a, ["full_name", "nama_guru", "nama", "name"], "");
      const nameB = pickText(b, ["full_name", "nama_guru", "nama", "name"], "");
      return nameA.localeCompare(nameB, "id", { sensitivity: "base" });
    });

    if (!q) return sorted;
    return sorted.filter((r) => {
      const haystack = [
        pickText(r, ["full_name", "nama_guru", "nama", "name"], ""),
        pickText(r, ["nip", "nuptk", "nik"], ""),
        pickText(r, ["specialty", "subject_name", "mapel", "mata_pelajaran", "bidang_studi"], ""),
        pickText(r, ["phone", "no_hp", "hp", "wa", "whatsapp"], ""),
        pickText(r, ["homeroom_class", "wali_kelas", "rombel"], ""),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, query]);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <UserCheck className="h-6 w-6 text-emerald-600" />
            Data Guru
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Daftar tenaga pendidik tersinkron langsung dengan data master admin.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, NIP, mapel, no. HP..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          {errorMsg}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-600">
              <th className="py-3 px-4 w-12">No</th>
              <th className="py-3 px-4">Nama Guru</th>
              <th className="py-3 px-4">NIP / NUPTK</th>
              <th className="py-3 px-4">Bidang / Mapel</th>
              <th className="py-3 px-4">No. HP / WA</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-400">
                  Memuat data guru...
                </td>
              </tr>
            ) : filteredRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-400">
                  Tidak ada data guru yang cocok.
                </td>
              </tr>
            ) : (
              filteredRows.map((g, i) => {
                const nama = pickText(g, ["full_name", "nama_guru", "nama", "name"]);
                const nip = pickText(g, ["nip", "nuptk", "nik"]);
                const mapel = pickText(g, [
                  "specialty",
                  "subject_name",
                  "mapel",
                  "mata_pelajaran",
                  "bidang_studi",
                ]);
                const phone = pickText(g, ["phone", "no_hp", "hp", "wa", "whatsapp"]);
                const waDigits = phone !== "-" ? toWaNumber(phone) : "";
                const status = pickText(g, ["status", "kepegawaian"], "AKTIF");

                return (
                  <tr key={String(g.id ?? `${nama}-${i}`)} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 text-slate-500">{i + 1}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{nama}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">{nip}</td>
                    <td className="py-2.5 px-4 text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        {mapel}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                      {waDigits ? (
                        <a
                          href={`https://wa.me/${waDigits}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-medium"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {phone}
                        </a>
                      ) : (
                        phone
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                        <ShieldCheck className="h-3 w-3" />
                        {status}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
