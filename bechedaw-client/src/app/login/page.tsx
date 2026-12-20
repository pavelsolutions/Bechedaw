"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { authClient, signIn } from "@/lib/auth-client";
import { AuthAside } from "@/components/marketplace/auth-aside";
import { toast } from "@/components/ui/toast";

function dashboardForRole(role?: string | null) {
  const normalized = role?.toLowerCase();
  if (normalized === "admin") return "/dashboard/admin";
  if (normalized === "seller") return "/dashboard/seller";
  return "/dashboard/user";
}

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    // Do not pass callbackURL here: Better Auth would immediately redirect to
    // it before we can resolve the user's role and pick the right dashboard.
    const result = await signIn.email({
      email,
      password,
    });

    setLoading(false);

    if (result.error) {
      const message = result.error.message || "Invalid email or password.";
      setError(message);
      toast.add({
        title: "Could not log in",
        description: message,
        type: "error",
      });
      return;
    }

    let role = (result.data?.user as { role?: string } | undefined)?.role;
    if (!role) {
      const sessionResult = await authClient.getSession();
      role = (sessionResult.data?.user as { role?: string } | undefined)?.role;
    }
    const destination = dashboardForRole(role);

    toast.add({
      title: "Welcome back!",
      description: "You are now logged in.",
      type: "success",
    });
    router.replace(destination);
    router.refresh();
  };

  return (
    <main className="container-main grid min-h-[650px] items-start gap-10 py-14 md:grid-cols-2">
      <div className="mx-auto w-full max-w-md">
        <div className="section-kicker">WELCOME TO THE COMMUNITY</div>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight">
          Good to see you again.
        </h1>
        <p className="mt-3 text-muted-foreground">
          Log in and pick up where you left off.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
          <label>
            <span className="label">Email address</span>
            <input
              required
              name="email"
              type="email"
              autoComplete="email"
              className="field"
              placeholder="you@example.com"
            />
          </label>
          <label>
            <span className="label">Password</span>
            <input
              required
              name="password"
              type="password"
              autoComplete="current-password"
              className="field"
              placeholder="At least 6 characters"
            />
          </label>

          {error ? (
            <p
              role="alert"
              className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary mt-2 self-start"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="loading-orbit" /> Please
                wait...
              </>
            ) : (
              <>
                Log in <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-sm text-muted-foreground">
          New around here?{" "}
          <Link href="/register" className="font-extrabold text-primary">
            Create an account
          </Link>
        </p>
      </div>

      <AuthAside
        kicker="A LITTLE GOOD IN YOUR DAY"
        title="Good things are waiting."
        copy="Pick up where you left off — your saved finds, orders, and community updates are all here."
        links={[
          {
            href: "/browse",
            label: "Browse listings",
            detail: "See what’s ready for a second life",
          },
          {
            href: "/become-a-seller",
            label: "Start selling",
            detail: "Give pre-loved things a new home",
          },
          {
            href: "/about",
            label: "Our story",
            detail: "Why we believe in buying secondhand",
          },
        ]}
      />
    </main>
  );
}
