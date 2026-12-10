import ProfileForm from "@/components/ProfileForm";
import LogoutButton from "@/components/LogoutButton";
import { pageCtx } from "@/lib/ctx";
import { storageBackend } from "@/lib/store";

export default async function Settings() {
  const { st, session } = await pageCtx();
  const p = st.profile!;
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="text-2xl font-bold">Settings</h1>
      <ProfileForm initial={{ name: p.name, examDate: p.examDate, examBooked: p.examBooked, hoursPerDay: p.hoursPerDay, studyTimes: p.studyTimes }} submitLabel="Save and re-plan" next="/plan" />
      <div className="card text-sm">
        <p>Signed in as <strong>{session.email}</strong></p>
        <p className="muted mt-1">Progress is saved in {storageBackend() === "postgres" ? "your Postgres database" : "Vercel Blob storage"} and syncs across devices.</p>
        <div className="mt-3"><LogoutButton /></div>
      </div>
    </div>
  );
}
