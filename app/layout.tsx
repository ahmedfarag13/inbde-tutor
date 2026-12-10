import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getSession } from "@/lib/auth";
import Nav from "@/components/Nav";

export const metadata: Metadata = {
  title: "Professor Hale · INBDE Tutor",
  description: "Personal INBDE preparation: diagnostic, daily sessions, spaced repetition, mocks.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1f6f78" };

const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        {session && <Nav name={session.name} />}
        <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-4 sm:pt-6">{children}</main>
      </body>
    </html>
  );
}
