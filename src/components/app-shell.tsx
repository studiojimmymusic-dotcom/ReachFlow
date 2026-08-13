import Link from "next/link";

const links = [
  { href: "/app", label: "Dashboard" },
  { href: "/app/campaigns", label: "Campaigns" },
  { href: "/app/inbox", label: "Inbox" },
  { href: "/app/settings", label: "Settings" },
];

export async function AppShell({
  children,
  workspaceName,
}: {
  children: React.ReactNode;
  workspaceName: string;
}) {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#f7f4ef_0%,_#fafaf9_45%,_#f5f5f4_100%)]">
      <header className="border-b border-stone-200/80 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-8">
            <Link href="/app" className="font-semibold tracking-tight text-stone-900">
              ReachFlow
            </Link>
            <nav className="hidden items-center gap-4 text-sm text-stone-600 md:flex">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="hover:text-stone-900"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm text-stone-600">
            <span className="hidden sm:inline">{workspaceName}</span>
            <form action="/auth/signout" method="post">
              <button className="rounded-md px-2 py-1 hover:bg-stone-100">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
