"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  Bell,
  ChevronDown,
  Menu,
  Search,
  ShoppingBag,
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
      className="inline-flex items-center gap-2.5 font-extrabold tracking-tight text-foreground"
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-white">
        <ShoppingBag size={19} />
      </span>
      <span className="text-xl">
        bechedaw<span className="text-primary">.</span>
      </span>
    </Link>
  );
}

export function Navbar() {
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user as
    | { id?: string; name?: string; role?: string }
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

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    router.push(`/browse?q=${encodeURIComponent(search)}`);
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

  return (
    <>
      <div className="bg-[#e8f2ed] py-2 text-center text-[11px] font-semibold tracking-wide text-primary">
        A little change can make a big difference.{" "}
        <Link href="/about" className="underline underline-offset-2">
          Discover our story
        </Link>{" "}
        <span aria-hidden="true">→</span>
      </div>
      <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur">
        <div className="container-main flex h-[76px] items-center justify-between gap-5">
          <Brand />

          <nav className="hidden items-center gap-7 text-[13px] font-bold lg:flex">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-primary">
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <form
              onSubmit={submitSearch}
              className="hidden items-center rounded-lg bg-muted px-3 md:flex"
            >
              <Search size={16} className="text-muted-foreground" />
              <input
                aria-label="Search listings"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search finds..."
                className="w-28 bg-transparent px-2 py-2.5 text-xs lg:w-32"
              />
            </form>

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
                    className="flex size-10 items-center justify-center rounded-lg hover:bg-muted"
                  >
                    <Bell size={19} />
                  </button>
                  {noticesOpen ? (
                    <div className="absolute right-0 top-12 w-72 rounded-xl border border-border bg-white p-4 shadow-xl">
                      <strong>Notifications</strong>
                      <div className="mt-3 flex flex-col gap-3 text-sm text-muted-foreground">
                        <p>You’re all caught up.</p>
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
                    className="flex items-center gap-2 rounded-lg px-2 py-2 font-bold"
                  >
                    <span className="flex size-8 items-center justify-center rounded-full bg-secondary text-primary">
                      {(user.name || "B").charAt(0).toUpperCase()}
                    </span>
                    <ChevronDown size={15} />
                  </button>
                  {accountOpen ? (
                    <div className="absolute right-0 top-12 flex w-48 flex-col rounded-xl border border-border bg-white p-2 shadow-xl">
                      <Link
                        href={dashboardPath}
                        onClick={() => setAccountOpen(false)}
                        className="rounded-lg px-3 py-2 hover:bg-muted"
                      >
                        Dashboard
                      </Link>
                      <Link
                        href={secondaryLink.href}
                        onClick={() => setAccountOpen(false)}
                        className="rounded-lg px-3 py-2 hover:bg-muted"
                      >
                        {secondaryLink.label}
                      </Link>
                      <Link
                        href={`${dashboardPath}?tab=profile`}
                        onClick={() => setAccountOpen(false)}
                        className="rounded-lg px-3 py-2 hover:bg-muted"
                      >
                        Profile settings
                      </Link>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="rounded-lg px-3 py-2 text-left hover:bg-muted"
                      >
                        Log out
                      </button>
                    </div>
                  ) : null}
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden px-3 py-2 text-[13px] font-bold sm:block"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="btn-primary hidden text-[13px] sm:inline-flex"
                >
                  Sign up →
                </Link>
              </>
            )}

            <button
              type="button"
              aria-label="Toggle navigation"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((value) => !value)}
              className="p-2 lg:hidden"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <nav className="container-main flex flex-col gap-4 border-t border-border py-5 font-bold lg:hidden">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            {session && user ? (
              <>
                <Link href={dashboardPath} onClick={() => setMobileOpen(false)}>
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-left"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  Log in
                </Link>
                <Link href="/register" onClick={() => setMobileOpen(false)}>
                  Sign up
                </Link>
              </>
            )}
          </nav>
        ) : null}
      </header>
    </>
  );
}
