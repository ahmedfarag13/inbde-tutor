import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createSession } from "@/lib/auth";
import { findUserByEmail } from "@/lib/store";

export async function POST(req: Request) {
  const { email, password } = await req.json();
  const u = email ? await findUserByEmail(String(email).trim()) : null;
  if (!u || !(await bcrypt.compare(String(password || ""), u.password_hash))) return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
  await createSession({ uid: u.id, email: u.email, name: u.name });
  return NextResponse.json({ ok: true, next: "/today" });
}
