"use client";

import { useState } from "react";
import { KeyRound, X, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

type ResetPasswordModalProps = {
  userId?: string | null;
  email?: string | null;
  studentName: string;
  onDone?: () => void;
};

export default function ResetPasswordModal({
  userId,
  email,
  studentName,
  onDone,
}: ResetPasswordModalProps) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setMsg({ type: "err", text: "Sesi admin berakhir, silakan login ulang." });
        return;
      }

      const res = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId: userId || undefined,
          email: email || undefined,
          newPassword: password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data?.error || "Gagal reset password." });
        return;
      }

      setMsg({ type: "ok", text: `Password ${studentName} berhasil direset.` });
      setPassword("");
      onDone?.();
    } catch {
      setMsg({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setMsg(null);
          setOpen(true);
        }}
        title="Reset Password Siswa"
        className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
      >
        <KeyRound className="h-3.5 w-3.5" />
        Reset PW
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-sm font-semibold text-slate-800">
                Reset Password — {studentName}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div className="text-xs text-slate-500">
                Email: <span className="font-medium text-slate-700">{email || "-"}</span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Password Baru (min. 8 karakter)
                </label>
                <input
                  type="text"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Contoh: Fania2026!"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              {msg && (
                <div
                  className={`rounded-lg px-3 py-2 text-xs ${
                    msg.type === "ok"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {msg.text}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Simpan Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
