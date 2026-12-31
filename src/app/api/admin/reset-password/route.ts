import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function POST(req: NextRequest) {
  try {
    if (!serviceRoleKey) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY belum diatur di environment Vercel/server." },
        { status: 500 }
      );
    }

    const authHeader = req.headers.get("authorization");
    const token = authHeader?.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return NextResponse.json({ error: "Token login admin tidak ditemukan." }, { status: 401 });
    }

    // Verifikasi user yang memanggil API
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: caller, error: callerErr } = await userClient.auth.getUser(token);
    if (callerErr || !caller.user) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Pastikan pemanggil ber-role admin
    const { data: profile, error: profErr } = await adminClient
      .from("user_profiles")
      .select("role")
      .eq("id", caller.user.id)
      .single();

    if (profErr || profile?.role !== "admin") {
      return NextResponse.json({ error: "Akses ditolak: khusus Admin." }, { status: 403 });
    }

    const body = await req.json();
    const userId = String(body?.userId || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const newPassword = String(body?.newPassword || "");

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "Password baru minimal 8 karakter." },
        { status: 400 }
      );
    }

    let targetUserId = userId;
    if (!targetUserId && email) {
      const { data: listData, error: listErr } = await adminClient.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      if (listErr) throw listErr;
      const found = listData.users.find((u) => (u.email || "").toLowerCase() === email);
      targetUserId = found?.id || "";
    }

    if (!targetUserId) {
      return NextResponse.json(
        { error: "Akun Auth siswa tidak ditemukan (cek user_id / email)." },
        { status: 404 }
      );
    }

    const { error: updateErr } = await adminClient.auth.admin.updateUserById(targetUserId, {
      password: newPassword,
    });

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      message: "Password siswa berhasil direset.",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat reset password.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
