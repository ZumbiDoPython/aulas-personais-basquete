import Link from "next/link";

const links = [
  { href: "/#pacotes", label: "Pacotes" },
  { href: "/#professor", label: "Professor" },
  { href: "/#como-funciona", label: "Como funciona" },
  { href: "/#regras", label: "Regras" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-wide">
          <span className="size-2.5 rounded-full bg-court" aria-hidden />
          Personal Flex
        </Link>
        <nav className="ml-auto hidden items-center gap-6 text-sm text-muted md:flex" aria-label="Seções">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-foreground">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Link
            href="/entrar"
            className="inline-flex h-10 items-center rounded-full px-3 text-sm text-foreground hover:bg-white/5"
          >
            Entrar
          </Link>
          <Link
            href="/#pacotes"
            className="inline-flex h-10 items-center rounded-full bg-court px-4 text-sm font-semibold text-court-ink"
          >
            Contratar
          </Link>
        </div>
      </div>
      <nav
        className="flex gap-4 overflow-x-auto border-t border-white/10 px-5 py-2 text-sm text-muted md:hidden"
        aria-label="Seções"
      >
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="shrink-0 py-1 hover:text-foreground">
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-sm text-muted md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-semibold text-foreground">Personal Flex Basquete</p>
          <p className="mt-2 max-w-sm">
            Treinos individuais, em duplas ou trios. Você escolhe quando treinar.
          </p>
        </div>
        <div className="flex gap-5">
          <Link href="/#pacotes" className="hover:text-foreground">
            Pacotes
          </Link>
          <Link href="/entrar" className="hover:text-foreground">
            Acessar
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function SiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
