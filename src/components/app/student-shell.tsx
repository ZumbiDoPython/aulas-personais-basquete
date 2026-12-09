"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutStudent } from "@/app/entrar/student-actions";

const nav = [
  { href: "/aluno", label: "Início" },
  { href: "/aluno/compras", label: "Compras" },
  { href: "/aluno/carteira", label: "Carteira" },
  { href: "/aluno/agenda", label: "Agenda" },
];

function active(pathname: string, href: string) {
  if (href === "/aluno") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function StudentAppShell({
  children,
  name,
}: {
  children: React.ReactNode;
  name: string;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <Link href="/aluno" className="text-sm font-semibold">
            Personal Flex
          </Link>
          <p className="hidden text-xs text-muted sm:block">{name}</p>
          <form action={logoutStudent} className="ml-auto">
            <button type="submit" className="text-xs text-muted">
              Sair
            </button>
          </form>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2" aria-label="Área do aluno">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${
                active(pathname, item.href) ? "bg-court text-court-ink" : "text-muted"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <div className="flex-1 pb-8">{children}</div>
    </div>
  );
}
