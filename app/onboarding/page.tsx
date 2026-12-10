import { redirect } from "next/navigation";
import ProfileForm from "@/components/ProfileForm";
import { pageCtx } from "@/lib/ctx";
import { EXAM_FACTS } from "@/lib/blueprint";

export default async function Onboarding() {
  const { session, st } = await pageCtx({ allowNoProfile: true });
  if (st.profile) redirect("/today");
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="card">
        <p className="text-sm font-semibold text-brand">Professor Hale</p>
        <h1 className="mt-1 text-2xl font-bold">Let&apos;s set your target.</h1>
        <p className="muted mt-2 text-sm leading-relaxed">
          The INBDE is {EXAM_FACTS.totalItems} items over two days, scored 49–99, and you need a {EXAM_FACTS.passScale} to pass.
          We start today with a diagnostic covering all 10 Foundation Knowledge areas and the 3 clinical content areas.
          From there I build your day-by-day plan and adjust it every day. Your exam isn&apos;t booked yet, so I&apos;ve put in a target about 30 days out.
          I&apos;ll tell you plainly whether you&apos;re ready before you book.
        </p>
      </div>
      <ProfileForm initial={{ name: session.name, examDate: "2027-01-09", examBooked: false, hoursPerDay: 4, studyTimes: ["Morning", "Afternoon", "Evening", "Late night"] }} submitLabel="Build my plan" next="/today" />
    </div>
  );
}
