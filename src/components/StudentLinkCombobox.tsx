"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

export type StudentOption = {
  id: string;
  name?: string | null;
  rombel?: string | null;
  full_name?: string | null;
  student_name?: string | null;
  nisn?: string | null;
  rombel_name?: string | null;
  class_name?: string | null;
};

type Props = {
  students: StudentOption[];
  value: string;
  placeholder?: string;
  accountNameHint?: string;
  onChange: (studentId: string) => void;
};

function getStudentName(s: StudentOption): string {
  return String(s.name || s.full_name || s.student_name || "").trim();
}

function getStudentRombel(s: StudentOption): string {
  return String(s.rombel || s.rombel_name || s.class_name || "").trim();
}

export default function StudentLinkCombobox({
  students,
  value,
  placeholder = "Cari nama, NISN, atau kelas...",
  accountNameHint = "",
  onChange,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement | null>(null);

  const selected = useMemo(
    () => students.find((s) => String(s.id) === String(value)) ?? null,
    [students, value]
  );

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = students.map((s) => {
      const name = getStudentName(s);
      const rombel = getStudentRombel(s);
      const nisn = String(s.nisn || "").trim();
      const hay = `${name} ${rombel} ${nisn}`.toLowerCase();
      return { s, name, rombel, nisn, hay };
    });

    if (!q) {
      const hint = accountNameHint.trim().toLowerCase();
      const sorted = [...base].sort((a, b) => {
        if (hint) {
          const aHit = a.name.toLowerCase().includes(hint) ? 0 : 1;
          const bHit = b.name.toLowerCase().includes(hint) ? 0 : 1;
          if (aHit !== bHit) return aHit - bHit;
        }
        return a.name.localeCompare(b.name, "id");
      });
      return sorted.slice(0, 30);
    }

    const tokens = q.split(/\s+/).filter(Boolean);
    return base
      .filter((item) => tokens.every((t) => item.hay.includes(t)))
      .slice(0, 30);
  }, [students, query, accountNameHint]);

  const displayText = open
    ? query
    : selected
      ? `${getStudentName(selected)}${getStudentRombel(selected) ? ` (${getStudentRombel(selected)})` : ""}`
      : "";

  return (
    <div ref={rootRef} className="relative min-w-[250px]">
      <div className="flex items-center rounded-lg border border-[#cfe0da] bg-white px-2.5 py-1.5 text-xs focus-within:border-[#0f766e] focus-within:ring-2 focus-within:ring-[#0f766e]/15">
        <input
          type="text"
          value={displayText}
          placeholder={placeholder}
          onFocus={() => {
            setQuery("");
            setOpen(true);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          className="w-full bg-transparent text-slate-800 placeholder:text-slate-400 focus:outline-none"
        />
        {value ? (
          <button
            type="button"
            title="Lepas tautan siswa"
            onClick={() => {
              onChange("");
              setQuery("");
              setOpen(false);
            }}
            className="ml-1.5 rounded px-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            ×
          </button>
        ) : null}
      </div>

      {open && (
        <div className="absolute z-40 mt-1 max-h-64 w-80 overflow-y-auto rounded-xl border border-[#cfe0da] bg-white py-1 shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 px-3 py-1.5 text-[11px] text-slate-500">
            <span>{query.trim() ? `Hasil: ${filtered.length}` : "Saran / daftar awal"}</span>
            {selected && (
              <span className="rounded bg-[#e0f2ee] px-1.5 py-0.5 font-medium text-[#0f766e]">
                Tertaut
              </span>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="px-3 py-3 text-xs text-slate-500">
              Tidak ada siswa yang cocok dengan &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map(({ s, name, rombel, nisn }) => {
              const isCurrent = String(s.id) === String(value);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onChange(String(s.id));
                    setQuery("");
                    setOpen(false);
                  }}
                  className={`flex w-full flex-col items-start px-3 py-2 text-left text-xs transition ${
                    isCurrent
                      ? "bg-[#e0f2ee] font-semibold text-[#0f766e]"
                      : "text-slate-700 hover:bg-[#f3f8f6]"
                  }`}
                >
                  <span className="leading-snug">{name}</span>
                  <span className="mt-0.5 text-[11px] text-slate-500">
                    {rombel || "Tanpa rombel"}
                    {nisn ? ` · NISN ${nisn}` : ""}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
