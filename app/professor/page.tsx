import { pageCtx } from "@/lib/ctx";
import Chat from "@/components/Chat";
export default async function ProfessorPage() {
  const { st } = await pageCtx();
  return <Chat initial={st.chat.slice(-30).map((m) => ({ role: m.role, content: m.content }))} />;
}
