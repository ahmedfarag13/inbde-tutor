import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createSession } from "@/lib/auth";
import { bumpUserCount, countUsers, createUser, findUserByEmail } from "@/lib/store";

export async function POST(req: Request) {
  const { name, email, password } = await req.json();
  if (!email || !password || String(password).length < 8) return NextResponse.json({ error: "Email and an 8+ character password are required." }, { status: 400 });
  // Personal tutor: only the owner's account may be created (first sign-up), unless SIGNUP_OPEN=1.
  if (process.env.SIGNUP_OPEN !== "1" && (await countUsers()) > 0) return NextResponse.json({ error: "Sign-up is closed. This is a private tutor. Please log in." }, { status: 403 });
  if (await findUserByEmail(email)) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  const id = crypto.randomUUID();
  await createUser({ id, email: String(email).trim(), name: String(name || "").trim(), password_hash: await bcrypt.hash(String(password), 10) });
  await bumpUserCount();
  await createSession({ uid: id, email: String(email).toLowerCase(), name: String(name || "") });
  return NextResponse.json({ ok: true, next: "/onboarding" });
}
