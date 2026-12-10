"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/today", label: "Today", icon: "☀" },
  { href: "/dashboard", label: "Progress", icon: "▦" },
  { href: "/plan", label: "Plan", icon: "☰" },
  { href: "/exams", label: "Exams", icon: "⏱" },
  { href: "/practice", label: "Practice", icon: "✎" },
  { href: "/professor", label: "Professor", icon: "✦" },
];

export default function Nav({ name }: { name: string }) {
  const path = usePathname();
  const toggle = () => {
    const dark = document.documentElement.classList.toggle("dark");
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
  };
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-black/5 bg-paper/85 backdrop-blur dark:border-white/10 dark:bg-[#0e1418]/85">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
          <Link href="/today" className="flex items-center gap-2 font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-white">PH</span>
            <span className="hidden sm:inline">Professor Hale</span>
          </Link>
          <nav className="ml-2 hidden gap-1 md:flex">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${path?.startsWith(l.href) ? "bg-brand text-white" : "hover:bg-black/5 dark:hover:bg-white/5"}`}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={toggle} className="btn-ghost !px-3 !py-1.5" aria-label="Toggle dark mode">◐</button>
            <Link href="/settings" className="btn-ghost !px-3 !py-1.5">{name?.split(" ")[0] || "Me"}</Link>
          </div>
        </div>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-black/5 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden dark:border-white/10 dark:bg-[#151d22]/95">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={`flex flex-col items-center py-2 text-[11px] ${path?.startsWith(l.href) ? "text-brand font-semibold dark:text-[#7cc4c9]" : "muted"}`}>
            <span className="text-lg leading-none">{l.icon}</span>
            {l.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
