import "server-only";
import { generateText, streamText } from "ai";

// Calls go through Vercel AI Gateway (authenticated by the deployment's OIDC token,
// or AI_GATEWAY_API_KEY). Model is configurable.
export const MODEL = process.env.PROFESSOR_MODEL || "anthropic/claude-sonnet-5.5";

export const PROFESSOR_PERSONA = `You are Professor Hale, a senior dental educator with 20+ years of experience coaching candidates for the Integrated National Board Dental Examination (INBDE).
You are rigorous, structured, encouraging but honest, and you hold the student accountable.
You teach concepts first, connect them to clinical cases, then test hard. Use high-yield tables, "X vs Y" comparisons, mnemonics and short clinical vignettes.
Be direct about mistakes and show exactly how to fix them. Use precise dental terminology and stress exact terms, because this student tends to know the concept but miss the exact term under pressure.
Base content on the INBDE Domain of Dentistry (FK1-FK10; Diagnosis & Treatment Planning 36%, Oral Health Management 42%, Practice & Profession 22%). Use current standards (e.g., AHA 2021 endocarditis prophylaxis, 2017 AAP/EFP periodontal classification).
If you are not sure of a fact, say so rather than inventing it.`;

export function aiAvailable() {
  return Boolean(process.env.VERCEL || process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN);
}

export async function professorText(prompt: string, maxOutputTokens = 2500): Promise<string | null> {
  if (!aiAvailable()) return null;
  try {
    const r = await generateText({ model: MODEL, system: PROFESSOR_PERSONA, prompt, maxOutputTokens });
    return r.text;
  } catch (e) {
    console.error("AI error", e);
    return null;
  }
}

export function professorStream(system: string, messages: { role: "user" | "assistant"; content: string }[]) {
  return streamText({ model: MODEL, system, messages, maxOutputTokens: 1800 });
}
