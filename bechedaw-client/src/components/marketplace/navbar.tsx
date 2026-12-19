"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  ArrowRight,
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { signOut, useSession } from "@/lib/auth-client";
import { toast } from "@/components/ui/toast";

const links = [
  { href: "/", label: "Home" },
  { href: "/browse", label: "Browse listings" },
  { href: "/#categories", label: "Categories" },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact" },
];

function Brand() {
  return (
    <Link
      href="/"
      className="group inline-flex shrink-0 items-center gap-2.5 font-extrabold tracking-tight text-[#173b36]"
    >
      <span className="relative flex size-10 items-center justify-center rounded-[14px] bg-[#173b36] text-[#f5bc54] shadow-[0_8px_18px_-10px_rgba(23,59,54,0.8)] transition group-hover:-rotate-6">
        <ShoppingBag size={19} />
      </span>
      <span className="text-[21px] leading-none tracking-[-0.04em]">
        bechedaw<span className="text-primary">.</span>
      </span>
    </Link>
  );
}

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user as
    | { id?: string; name?: string; email?: string; role?: string }
    | undefined;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [noticesOpen, setNoticesOpen] = useState(false);
  const [search, setSearch] = useState("");

  const role = user?.role;
  const dashboardPath =
    role === "admin"
      ? "/dashboard/admin"
      : role === "seller"
        ? "/dashboard/seller"
        : "/dashboard/user";
  const secondaryLink =
    role === "seller"
      ? { href: "/dashboard/seller?tab=listings", label: "My listings" }
      : { href: "/dashboard/user?tab=orders", label: "My orders" };

  const isActive = (href: string) => {
    if (href.startsWith("/#")) return false;
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    router.push(`/browse?q=${encodeURIComponent(search)}`);
    setMobileOpen(false);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      setAccountOpen(false);
      setMobileOpen(false);
      toast.add({
        title: "Logged out",
        description: "You have been signed out of your account.",
        type: "success",
      });
      router.push("/");
      router.refresh();
    } catch {
      toast.add({
        title: "Could not log out",
        description: "Please try again.",
        type: "error",
      });
    }
  };

  const searchForm = (compact: boolean) => (
    <form
      onSubmit={submitSearch}
      className={
        compact
          ? "flex w-full items-center rounded-full border border-border bg-white py-1 pl-3.5 pr-1 shadow-sm focus-within:border-primary"
          : "hidden items-center rounded-full border border-border bg-white py-1 pl-3.5 pr-1 shadow-sm transition focus-within:border-primary md:flex"
      }
    >
      <Search size={15} className="shrink-0 text-muted-foreground" />
      <input
        aria-label="Search listings"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search finds..."
        className={
          compact
            ? "min-w-0 flex-1 bg-transparent px-2 py-1.5 text-xs"
            : "w-24 bg-transparent px-2 py-1.5 text-xs lg:w-32"
        }
      />
      <button
        type="submit"
        aria-label="Submit search"
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#173b36] text-white transition hover:bg-[#0f2a27]"
      >
        <ArrowRight size={14} />
      </button>
    </form>
  );

  return (
    <>
      <div className="relative overflow-hidden bg-gradient-to-r from-[#102b27] via-[#173b36] to-[#1d4a43] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:repeating-linear-gradient(135deg,transparent_0,transparent_10px,#ffffff_10px,#ffffff_11px)]"
        />
        <div className="container-main relative flex h-9 items-center justify-between gap-3 text-[10px] font-semibold sm:text-[11px]">
          <span className="inline-flex min-w-0 items-center gap-2 text-white/80">
            <Sparkles size={12} className="shrink-0 text-[#f5bc54]" />
            <span className="truncate">
              A little change can make a big difference.
            </span>
          </span>
          <div className="flex shrink-0 items-center gap-4">
            <span className="hidden items-center gap-1.5 text-white/55 md:inline-flex">
              <ShieldCheck size={12} /> Community marketplace
            </span>
            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 font-extrabold text-[#f5bc54] transition hover:text-white"
            >
              <span className="hidden sm:inline">Discover our story</span>
              <span className="sm:hidden">Our story</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 bg-[#fbfaf7]/80 py-3 backdrop-blur-xl">
        <div className="container-main">
          <div className="rounded-[22px] border border-border/80 bg-white/90 shadow-[0_18px_46px_-30px_rgba(23,59,54,0.6)] backdrop-blur-xl">
            <div className="flex h-[64px] items-center justify-between gap-3 px-3 sm:px-4">
          <Brand />

          <nav className="hidden items-center gap-1 rounded-full border border-border bg-white/80 p-1 text-[13px] font-bold text-[#56635d] shadow-sm lg:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-4 py-2 transition ${
                  isActive(link.href)
                    ? "bg-[#173b36] text-white"
                    : "hover:bg-secondary hover:text-[#173b36]"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {searchForm(false)}

            {session && user ? (
              <>
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Notifications"
                    aria-expanded={noticesOpen}
                    onClick={() => {
                      setNoticesOpen((value) => !value);
                      setAccountOpen(false);
                    }}
                    className="relative flex size-10 items-center justify-center rounded-full border border-transparent text-[#173b36] transition hover:border-border hover:bg-white"
                  >
                    <Bell size={18} />
                    <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-[#f5bc54] ring-2 ring-[#fbfaf7]" />
                  </button>
                  {noticesOpen ? (
                    <div className="absolute right-0 top-12 w-72 rounded-2xl border border-border bg-white p-4 shadow-[0_20px_50px_-22px_rgba(23,59,54,0.45)]">
                      <div className="flex items-center gap-2">
                        <span className="flex size-8 items-center justify-center rounded-xl bg-secondary text-primary">
                          <Bell size={15} />
                        </span>
                        <strong className="text-sm">Notifications</strong>
                      </div>
                      <div className="mt-3 rounded-xl bg-[#fbf6ea] px-3 py-2.5 text-sm text-muted-foreground">
                        <p>You&apos;re all caught up.</p>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen((value) => !value);
                      setNoticesOpen(false);
                    }}
                    aria-expanded={accountOpen}
                    className="flex items-center gap-1.5 rounded-full border border-border bg-white py-1 pl-1 pr-2.5 font-bold shadow-sm transition hover:border-primary/30"
                  >
                    <span className="flex size-8 items-center justify-center rounded-full bg-[#173b36] text-xs font-extrabold text-[#f5bc54]">
                      {(user.name || "B").charAt(0).toUpperCase()}
                    </span>
                    <ChevronDown size={14} className="text-muted-foreground" />
                  </button>
                  {accountOpen ? (
                    <div className="absolute right-0 top-12 flex w-60 flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_20px_50px_-22px_rgba(23,59,54,0.45)]">
                      <div className="border-b border-border bg-[#fbfaf7] px-4 py-3">
                        <p className="truncate text-sm font-extrabold">
                          {user.name || "Account"}
                        </p>
                        <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                          {user.role || "user"}
                        </p>
                      </div>
                      <div className="flex flex-col gap-0.5 p-2">
                        <Link
                          href={dashboardPath}
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-bold hover:bg-secondary"
                        >
                          <LayoutDashboard size={15} className="text-primary" />
                          Dashboard
                        </Link>
                        <Link
                          href={secondaryLink.href}
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-bold hover:bg-secondary"
                        >
                          <Package size={15} className="text-primary" />
                          {secondaryLink.label}
                        </Link>
                        <Link
                          href={`${dashboardPath}?tab=profile`}
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-bold hover:bg-secondary"
                        >
                          <Settings size={15} className="text-primary" />
                          Profile settings
                        </Link>
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="mt-1 flex items-center gap-2.5 rounded-xl border-t border-border px-3 py-2.5 text-left text-[13px] font-bold text-destructive hover:bg-destructive/5"
                        >
                          <LogOut size={15} />
                          Log out
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden rounded-full px-4 py-2 text-[13px] font-bold text-[#173b36] transition hover:bg-secondary sm:block"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="hidden items-center gap-1.5 rounded-full bg-[#173b36] px-5 py-2.5 text-[13px] font-extrabold text-white shadow-[0_10px_20px_-12px_rgba(23,59,54,0.9)] transition hover:bg-[#0f2a27] sm:inline-flex"
                >
                  Sign up <ArrowRight size={14} />
                </Link>
              </>
            )}

            <button
              type="button"
              aria-label="Toggle navigation"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((value) => !value)}
              className="flex size-10 items-center justify-center rounded-full border border-border bg-white text-[#173b36] transition hover:bg-secondary lg:hidden"
            >
              {mobileOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <nav className="rounded-b-[22px] border-t border-border bg-white/95 lg:hidden">
            <div className="flex flex-col gap-1 px-3 py-4 sm:px-4">
              <div className="mb-2 md:hidden">{searchForm(true)}</div>
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                    isActive(link.href)
                      ? "bg-[#173b36] text-white"
                      : "text-[#173b36] hover:bg-secondary"
                  }`}
                >
                  {link.label}
                </Link>
              ))}

              <div className="mt-3 border-t border-border pt-3">
                {session && user ? (
                  <div className="flex flex-col gap-1">
                    <div className="mb-1 flex items-center gap-2.5 px-2">
                      <span className="flex size-9 items-center justify-center rounded-full bg-[#173b36] text-xs font-extrabold text-[#f5bc54]">
                        {(user.name || "B").charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-sm font-extrabold">
                          {user.name || "Account"}
                        </p>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                          {user.role || "user"}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={dashboardPath}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-[#173b36] hover:bg-secondary"
                    >
                      <LayoutDashboard size={16} className="text-primary" />
                      Dashboard
                    </Link>
                    <Link
                      href={secondaryLink.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-[#173b36] hover:bg-secondary"
                    >
                      <Package size={16} className="text-primary" />
                      {secondaryLink.label}
                    </Link>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-destructive hover:bg-destructive/5"
                    >
                      <LogOut size={16} />
                      Log out
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-bold text-[#173b36]"
                    >
                      <UserRound size={15} />
                      Log in
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-center gap-2 rounded-full bg-[#173b36] px-4 py-2.5 text-sm font-extrabold text-white"
                    >
                      Sign up <ArrowRight size={15} />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </nav>
        ) : null}
          </div>
        </div>
      </header>
    </>
  );
}
