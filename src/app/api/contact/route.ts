import { NextResponse } from "next/server";
import { Resend } from "resend";
import { profile } from "@/data/portfolio";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WINDOW_MS = 10 * 60 * 1000;
const requests = new Map<string, number[]>();

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Data formulir tidak valid." }, { status: 400 });
    }
    const { email, message, website } = body as Record<string, unknown>;

    // Bot yang mengisi kolom tersembunyi tidak diteruskan ke penyedia email.
    if (typeof website === "string" && website.length > 0) {
      return NextResponse.json({ ok: true });
    }
    if (typeof email !== "string" || !EMAIL_PATTERN.test(email) || email.length > 254) {
      return NextResponse.json({ error: "Masukkan alamat email yang valid." }, { status: 400 });
    }
    if (typeof message !== "string" || message.trim().length < 10 || message.length > 5000) {
      return NextResponse.json({ error: "Pesan harus berisi 10–5.000 karakter." }, { status: 400 });
    }
    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json({ error: "Layanan email belum dikonfigurasi. Silakan hubungi saya melalui alamat email di bawah." }, { status: 503 });
    }

    // Batasan lokal dasar; untuk traffic besar gunakan rate limit terdistribusi.
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    const now = Date.now();
    const recent = (requests.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
    if (recent.length >= 3) {
      return NextResponse.json({ error: "Terlalu banyak pesan. Coba lagi dalam 10 menit." }, { status: 429 });
    }
    requests.set(ip, [...recent, now]);

    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: process.env.CONTACT_FROM_EMAIL ?? "Website Faathin <onboarding@resend.dev>",
      to: profile.email,
      replyTo: email,
      subject: "Pesan baru dari portfolio Faathin",
      text: `Dari: ${email}\n\nPesan:\n${message.trim()}`,
    });
    if (error) {
      console.error("Contact email failed:", error.message);
      return NextResponse.json({ error: "Pesan belum dapat dikirim. Silakan coba lagi atau gunakan alamat email di bawah." }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Terjadi kesalahan saat memproses pesan." }, { status: 400 });
  }
}
