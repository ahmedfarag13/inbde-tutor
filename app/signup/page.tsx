import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import AuthForm from "@/components/AuthForm";
export default async function Page() {
  if (await getSession()) redirect("/today");
  return <AuthForm mode="signup" />;
}
