"use client";

import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { DashboardSkeleton } from "@/components/marketplace/loading";

export function StatusPill({ value }: { value?: string }) {
  return (
    <span className="inline-flex rounded-full bg-secondary px-2.5 py-1 text-xs font-bold capitalize text-primary">
      {(value || "—").replaceAll("-", " ")}
    </span>
  );
}

export function SectionCard({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-white p-5 md:p-6">
      {action ? (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">{title}</h2>
          {action}
        </div>
      ) : (
        <h2 className="mb-5 text-lg font-extrabold">{title}</h2>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-lg bg-muted p-8 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: ReactNode;
  icon: ComponentType<{ size?: number; className?: string }>;
}) {
  return (
    <div className="rounded-xl border border-border bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="rounded-lg bg-secondary p-2 text-primary">
          <Icon size={18} />
        </span>
      </div>
      <strong className="mt-4 block text-2xl font-extrabold">{value}</strong>
    </div>
  );
}

export function DashboardLoading({ text = "Loading your dashboard..." }: { text?: string }) {
  return <DashboardSkeleton text={text} />;
}

export function SignInPrompt() {
  return (
    <main className="container-main py-20">
      <h1 className="text-3xl font-extrabold">Please log in first.</h1>
      <Link href="/login" className="btn-primary mt-6">
        Log in <ArrowRight size={16} />
      </Link>
    </main>
  );
}

export function UnauthorizedPanel() {
  return (
    <main className="container-main py-28 text-center">
      <div className="section-kicker">ACCESS DENIED</div>
      <h1 className="mt-3 text-4xl font-extrabold">
        This page isn’t for this account.
      </h1>
      <p className="mt-3 text-muted-foreground">
        Let&apos;s get you back to the good stuff.
      </p>
      <Link href="/" className="btn-primary mt-6">
        Back to home <ArrowRight size={16} />
      </Link>
    </main>
  );
}

export type DashboardTab = readonly [string, string];

export function DashboardShell({
  name,
  role,
  tabs,
  activeTab,
  heading,
  headingAction,
  children,
}: {
  name?: string;
  role: "user" | "seller" | "admin";
  tabs: readonly DashboardTab[];
  activeTab: string;
  heading: string;
  headingAction?: ReactNode;
  children: ReactNode;
}) {
  const firstName = (name || "friend").trim().split(/\s+/)[0];
  const subtitle =
    role === "admin"
      ? "Here’s what’s happening in your marketplace."
      : role === "seller"
        ? "Your little corner of the marketplace."
        : "All your good finds, in one place.";

  return (
    <main className="container-main py-10">
      <div className="mb-8">
        <div className="section-kicker">{role.toUpperCase()} DASHBOARD</div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
          Hello, {firstName}.
        </h1>
        <p className="mt-2 text-muted-foreground">{subtitle}</p>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="h-fit w-full shrink-0 rounded-xl border border-border bg-white p-3 lg:w-56">
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {tabs.map(([id, label]) => (
              <Link
                key={id}
                href={`/dashboard/${role}?tab=${id}`}
                className={`whitespace-nowrap rounded-lg px-3 py-3 text-sm font-bold ${
                  activeTab === id
                    ? "bg-secondary text-primary"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold">{heading}</h2>
            {headingAction}
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}
