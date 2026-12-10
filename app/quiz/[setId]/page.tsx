import { notFound, redirect } from "next/navigation";
import QuizRunner from "@/components/QuizRunner";
import { pageCtx } from "@/lib/ctx";
import { questionMap } from "@/lib/questions";
import { TOPICS } from "@/lib/blueprint";

export default async function QuizPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  const { st } = await pageCtx();
  const set = st.sets[setId];
  if (!set) notFound();
  if (set.completedAt) redirect(`/results/${setId}`);
  const qmap = await questionMap();
  const questions = set.qids.map((id) => qmap[id]).filter(Boolean);
  return (
    <QuizRunner
      setId={set.id}
      mode={set.mode}
      label={set.label || set.mode}
      questions={questions}
      initialAnswers={set.answers}
      timeLimitSec={set.timeLimitSec}
      startedAt={set.startedAt}
      topicNames={Object.fromEntries(TOPICS.map((t) => [t.id, t.name]))}
    />
  );
}
