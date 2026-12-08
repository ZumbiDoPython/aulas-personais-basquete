"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { logoutProfessor } from "@/app/entrar/actions";
import { useMock } from "@/lib/mock/provider";
import type { Role } from "@/lib/mock/types";

const studentNav = [
  { href: "/aluno", label: "Início" },
  { href: "/aluno/carteira", label: "Carteira" },
  { href: "/aluno/agenda", label: "Agenda" },
  { href: "/aluno/compras", label: "Compras" },
  { href: "/aluno/avisos", label: "Avisos" },
];

const adminNav = [
  { href: "/admin", label: "Painel" },
  { href: "/admin/pagamentos", label: "Pagamentos" },
  { href: "/admin/alunos", label: "Alunos" },
  { href: "/admin/agenda", label: "Agenda" },
  { href: "/admin/pacotes", label: "Pacotes" },
  { href: "/admin/configuracoes", label: "Ajustes" },
];

function active(pathname: string, href: string) {
  if (href === "/aluno" || href === "/admin") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function StudentShell({ children }: { children: React.ReactNode }) {
  return (
    <AreaShell role="student" nav={studentNav} home="/aluno" switchTo="admin" switchHref="/admin" switchLabel="Painel">
      {children}
    </AreaShell>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <AreaShell
      role="admin"
      nav={adminNav}
      home="/admin"
      switchTo="student"
      switchHref="/aluno"
      switchLabel="Ver como aluna"
      promote
      signOut="professor"
    >
      {children}
    </AreaShell>
  );
}

function AreaShell({
  role,
  nav,
  home,
  switchTo,
  switchHref,
  switchLabel,
  promote = false,
  signOut = "demo",
  children,
}: {
  role: Role;
  nav: { href: string; label: string }[];
  home: string;
  switchTo: Role;
  switchHref: string;
  switchLabel: string;
  promote?: boolean;
  signOut?: "demo" | "professor";
  children: React.ReactNode;
}) {
  const { ready, role: current, roleRef, enter, leave } = useMock();
  const router = useRouter();
  const pathname = usePathname();
  const data = useMock().data;
  const viewer = data.students[0];

  useEffect(() => {
    if (!ready) return;
    if (roleRef.current === role) return;
    if (promote) {
      enter(role);
      return;
    }
    const actual = roleRef.current;
    if (actual === "student") router.replace("/aluno");
    else if (actual === "admin") router.replace("/admin");
    else router.replace("/entrar");
  }, [ready, current, role, roleRef, router, promote, enter]);

  const open = ready && current === role;

  return (
    <div className="flex min-h-full flex-col">
      {open ? (
      <header className="sticky top-0 z-30 border-b border-white/10 bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <Link href={home} className="text-sm font-semibold">
            Personal Flex
          </Link>
          <p className="hidden text-xs text-muted sm:block">
            Demonstração · {role === "student" ? viewer.name : "Professor"}
          </p>
          <div className="ml-auto flex items-center gap-2">
            {promote ? (
              <button
                type="button"
                className="text-xs text-court"
                onClick={() => {
                  enter(switchTo);
                  router.push(switchHref);
                }}
              >
                {switchLabel}
              </button>
            ) : (
              <Link href={switchHref} className="text-xs text-court">
                {switchLabel}
              </Link>
            )}
            {signOut === "professor" ? (
              <form action={logoutProfessor}>
                <button
                  type="submit"
                  className="text-xs text-muted"
                  onClick={() => leave()}
                >
                  Sair
                </button>
              </form>
            ) : (
              <button
                type="button"
                className="text-xs text-muted"
                onClick={() => {
                  leave();
                  router.push("/entrar");
                }}
              >
                Sair
              </button>
            )}
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2" aria-label="Área logada">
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
      ) : (
        <p className="p-6 text-sm text-muted">Abrindo a demonstração…</p>
      )}
      <div className={open ? "flex-1 pb-8" : "hidden"}>{children}</div>
    </div>
  );
}
