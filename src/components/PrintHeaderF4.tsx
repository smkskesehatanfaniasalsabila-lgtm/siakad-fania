"use client";

type PrintHeaderF4Props = {
  title?: string;
  subtitle?: string;
  docNumber?: string;
};

export default function PrintHeaderF4({
  title,
  subtitle,
  docNumber,
}: PrintHeaderF4Props) {
  const today = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="hidden print:block w-full mb-5 text-slate-900">
      {/* Kop Surat */}
      <div className="flex items-center justify-between gap-4 border-b-[3px] border-double border-slate-900 pb-3">
        {/* Logo Sekolah */}
        <div className="h-16 w-16 rounded-xl border-2 border-emerald-800 bg-emerald-50 flex items-center justify-center shrink-0">
          <span className="text-xl font-black text-emerald-900 tracking-tight">
            FS
          </span>
        </div>

        {/* Identitas Instansi */}
        <div className="flex-1 text-center leading-tight">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-700">
            Yayasan Pendidikan Kesehatan Fania Salsabila
          </p>
          <h1 className="text-lg font-extrabold uppercase tracking-wide text-slate-900 mt-0.5">
            SMKS Kesehatan Fania Salsabila
          </h1>
          <p className="text-[11px] font-medium text-slate-700 mt-0.5">
            NPSN: 10506165 • Kota Jambi, Provinsi Jambi
          </p>
          <p className="text-[10px] text-slate-600 mt-0.5">
            Program Keahlian: Teknologi Farmasi • Layanan Kesehatan • Teknik Laboratorium Medik
          </p>
        </div>

        {/* Info Dokumen Cetak */}
        <div className="w-28 text-right text-[9px] text-slate-600 shrink-0 leading-snug">
          <p className="font-semibold text-slate-800">TA 2026/2027</p>
          <p>Semester Genap</p>
          <p className="mt-1">{today}</p>
        </div>
      </div>

      {/* Judul Dokumen Opsional */}
      {(title || subtitle || docNumber) && (
        <div className="text-center mt-4 mb-2">
          {title && (
            <h2 className="text-sm font-bold uppercase underline underline-offset-4">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="text-[11px] text-slate-700 mt-1">{subtitle}</p>
          )}
          {docNumber && (
            <p className="text-[10px] text-slate-500 mt-0.5">
              Nomor: {docNumber}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
