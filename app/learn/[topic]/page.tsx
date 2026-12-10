import Link from "next/link";
import { notFound } from "next/navigation";
import { pageCtx } from "@/lib/ctx";
import { FK_BY_ID, CC_BY_ID, TOPIC_BY_ID, PHASES } from "@/lib/blueprint";
import { kvGet } from "@/lib/store";
import Lesson from "@/components/Lesson";
import StartButton from "@/components/StartButton";
import { MASTERY_PCT } from "@/lib/engine";

export default async function LearnPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const { st } = await pageCtx();
  const t = TOPIC_BY_ID[topic];
  if (!t) notFound();
  const cached = await kvGet<{ md: string }>(`lesson-${topic}`).catch(() => null);
  const scores = st.topicScores[topic] || [];
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link href="/today" className="muted text-sm">← Today</Link>
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          <span className="chip bg-brand-soft text-brand dark:bg-[#1c3438] dark:text-[#7cc4c9]">Phase {t.phase}: {PHASES[t.phase - 1].name}</span>
          {t.fk.map((f) => <span key={f} className="chip border border-black/10 dark:border-white/15" title={FK_BY_ID[f].name}>{f}</span>)}
          <span className="chip border border-black/10 dark:border-white/15">{CC_BY_ID[t.cc].name}</span>
          {st.mastered[topic] && <span className="chip bg-good text-white">Mastered {st.mastered[topic].pct}%</span>}
        </div>
      </div>
      <article className="card"><Lesson topic={topic} initial={cached?.md ?? null} keyPoints={t.keyPoints} /></article>
      <div className="card flex flex-wrap items-center gap-3">
        <div className="text-sm">
          <p className="font-semibold">Lesson quiz: 20 INBDE-style questions</p>
          <p className="muted">You need {MASTERY_PCT}% to move on.{scores.length ? ` Previous attempts: ${scores.join("%, ")}%.` : ""}</p>
        </div>
        <span className="ml-auto"><StartButton mode="lesson" topic={topic} busyText="Building your quiz…">Start quiz</StartButton></span>
      </div>
    </div>
  );
}
