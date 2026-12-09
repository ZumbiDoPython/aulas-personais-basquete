"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { logoutProfessor } from "@/app/entrar/actions";
import { useMock } from "@/lib/mock/provider";

const adminNav = [
  { href: "/admin", label: "Painel" },
  { href: "/admin/pagamentos", label: "Pagamentos" },
  { href: "/admin/alunos", label: "Alunos" },
  { href: "/admin/agenda", label: "Agenda" },
  { href: "/admin/pacotes", label: "Pacotes" },
  { href: "/admin/configuracoes", label: "Ajustes" },
];

function active(pathname: string, href: string) {
  if (href === "/admin") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function StudentShell({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { ready, role, roleRef, enter, leave } = useMock();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!ready) return;
    if (roleRef.current === "admin") return;
    enter("admin");
  }, [ready, role, roleRef, enter]);

  const open = ready && role === "admin";

  return (
    <div className="flex min-h-full flex-col">
      {open ? (
        <header className="sticky top-0 z-30 border-b border-white/10 bg-background/90 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
            <Link href="/admin" className="text-sm font-semibold">
              Personal Flex
            </Link>
            <p className="hidden text-xs text-muted sm:block">Professor</p>
            <div className="ml-auto">
              <form action={logoutProfessor}>
                <button
                  type="submit"
                  className="text-xs text-muted"
                  onClick={() => leave()}
                >
                  Sair
                </button>
              </form>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2" aria-label="Área logada">
            {adminNav.map((item) => (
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
      ) : (
        <p className="p-6 text-sm text-muted">Abrindo o painel…</p>
      )}
      <div className={open ? "flex-1 pb-8" : "hidden"}>{children}</div>
    </div>
  );
}
