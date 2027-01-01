"use client";

import { useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

type ImageUploaderProps = {
  folder: "logo" | "avatars";
  currentUrl?: string | null;
  onUploaded: (publicUrl: string) => void;
  label?: string;
};

export default function ImageUploader({
  folder,
  currentUrl,
  onUploaded,
  label = "Pilih / Ganti Gambar",
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Batasi ukuran maksimal 2 MB agar loading SIAKAD tetap cepat
    if (file.size > 2 * 1024 * 1024) {
      alert("Ukuran gambar maksimal 2 MB.");
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("siakad-media")
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        alert("Gagal upload gambar: " + uploadError.message);
        return;
      }

      const { data } = supabase.storage.from("siakad-media").getPublicUrl(filePath);
      if (data?.publicUrl) {
        onUploaded(data.publicUrl);
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex items-center gap-4">
      <div className="h-16 w-16 rounded-xl border border-[#cfe0da] bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
        {currentUrl ? (
          <img src={currentUrl} alt="Preview" className="h-full w-full object-cover" />
        ) : (
          <span className="text-[10px] text-slate-400 font-medium">Kosong</span>
        )}
      </div>

      <label className="inline-flex items-center gap-2 rounded-lg border border-[#cfe0da] bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer">
        {uploading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
        ) : (
          <Upload className="h-3.5 w-3.5 text-emerald-600" />
        )}
        <span>{uploading ? "Mengupload..." : label}</span>
        <input
          type="file"
          accept="image/png, image/jpeg, image/webp"
          onChange={handleFileChange}
          disabled={uploading}
          className="hidden"
        />
      </label>
    </div>
  );
}
