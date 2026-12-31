"use client";

type PrintSignatureF4Props = {
  city?: string;
  leftTitle?: string;
  leftName?: string;
  leftNip?: string;
  rightTitle?: string;
  rightName?: string;
  rightNip?: string;
  showQrNote?: boolean;
};

export default function PrintSignatureF4({
  city = "Jambi",
  leftTitle = "Waka Kurikulum / Petugas",
  leftName = "__________________________",
  leftNip = "",
  rightTitle = "Kepala Sekolah",
  rightName = "Arvandi, S.Kep.",
  rightNip = "SMKS Kesehatan Fania Salsabila",
  showQrNote = true,
}: PrintSignatureF4Props) {
  const today = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="hidden print:block w-full mt-10 pt-2 text-slate-900 break-inside-avoid">
      <div className="flex items-start justify-between gap-8 text-[11px]">
        {/* Kolom Kiri */}
        <div className="w-64 text-center">
          <p className="text-transparent select-none">Mengetahui,</p>
          <p className="font-medium mt-0.5">{leftTitle}</p>
          <div className="h-20" />
          <p className="font-bold underline underline-offset-2">{leftName}</p>
          {leftNip && <p className="text-[10px] text-slate-600 mt-0.5">{leftNip}</p>}
        </div>

        {/* Kolom Kanan (Kepala Sekolah) */}
        <div className="w-64 text-center">
          <p>
            {city}, {today}
          </p>
          <p className="font-medium mt-0.5">{rightTitle},</p>
          <div className="h-20" />
          <p className="font-bold underline underline-offset-2">{rightName}</p>
          {rightNip && <p className="text-[10px] text-slate-600 mt-0.5">{rightNip}</p>}
        </div>
      </div>

      {/* Catatan Verifikasi */}
      {showQrNote && (
        <div className="mt-8 pt-2 border-t border-slate-300 flex items-center justify-between text-[9px] text-slate-500">
          <span>
            Dicetak melalui FaniaSalsabila.OS • SIAKAD Resmi SMKS Kesehatan Fania Salsabila (NPSN: 10506165)
          </span>
          <span>Ukuran Kertas: F4 / Folio</span>
        </div>
      )}
    </div>
  );
}
