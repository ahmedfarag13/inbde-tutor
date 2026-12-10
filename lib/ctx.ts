import "server-only";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getSession, requireSession } from "./auth";
import { loadState } from "./engine";

/** For pages: requires login and a completed profile. */
export async function pageCtx(opts: { allowNoProfile?: boolean } = {}) {
  const session = await requireSession();
  const st = await loadState(session.uid);
  if (!st.profile && !opts.allowNoProfile) redirect("/onboarding");
  return { session, st };
}

/** For API routes. */
export async function apiCtx() {
  const session = await getSession();
  if (!session) return { error: NextResponse.json({ error: "Not logged in" }, { status: 401 }) } as const;
  const st = await loadState(session.uid);
  return { session, st } as const;
}
