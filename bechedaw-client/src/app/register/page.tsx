"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { signUp } from "@/lib/auth-client";
import { AuthAside } from "@/components/marketplace/auth-aside";
import { toast } from "@/components/ui/toast";

type RegistrationRole = "user" | "seller";

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<RegistrationRole>("user");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");
    const profileImage = String(form.get("profileImage") ?? "").trim();

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      toast.add({
        title: "Check your password",
        description: "Password must be at least 6 characters.",
        type: "warning",
      });
      return;
    }
    if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
      const message =
        "Password must include at least one uppercase and one lowercase letter.";
      setError(message);
      toast.add({
        title: "Check your password",
        description: message,
        type: "warning",
      });
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      toast.add({
        title: "Passwords do not match",
        description: "Please re-enter your password confirmation.",
        type: "warning",
      });
      return;
    }

    setLoading(true);
    const result = await signUp.email({
      name,
      email,
      password,
      ...(profileImage ? { image: profileImage } : {}),
      callbackURL: role === "seller" ? "/dashboard/user/become-seller" : "/",
    });

    setLoading(false);

    if (result.error) {
      const message = result.error.message || "Registration failed.";
      setError(message);
      toast.add({
        title: "Could not create account",
        description: message,
        type: "error",
      });
      return;
    }

    toast.add({
      title: "Account created",
      description:
        role === "seller"
          ? "Next, submit your seller application."
          : "Welcome to the Bechedaw community!",
      type: "success",
    });
    router.push(role === "seller" ? "/dashboard/user/become-seller" : "/");
    router.refresh();
  };

  return (
    <main className="container-main grid min-h-[650px] items-start gap-10 py-14 md:grid-cols-2">
      <div className="mx-auto w-full max-w-md">
        <div className="section-kicker">WELCOME TO THE COMMUNITY</div>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight">
          Make yourself at home.
        </h1>
        <p className="mt-3 text-muted-foreground">
          Join the community giving good things a second life.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
          <label>
            <span className="label">Full name</span>
            <input
              required
              name="name"
              autoComplete="name"
              maxLength={100}
              className="field"
              placeholder="Your name"
            />
          </label>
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
              autoComplete="new-password"
              minLength={6}
              className="field"
              placeholder="At least 6 characters"
            />
          </label>
          <label>
            <span className="label">Confirm password</span>
            <input
              required
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={6}
              className="field"
              placeholder="Repeat your password"
            />
          </label>
          <label>
            <span className="label">Profile image URL (optional)</span>
            <input
              name="profileImage"
              type="url"
              className="field"
              placeholder="https://..."
            />
          </label>

          <fieldset>
            <legend className="label">I want to</legend>
            <div className="flex gap-3">
              <label className="flex flex-1 cursor-pointer gap-2 rounded-lg border border-border p-3">
                <input
                  type="radio"
                  name="role"
                  value="user"
                  checked={role === "user"}
                  onChange={() => setRole("user")}
                  className="accent-[#0f766e]"
                />
                Buy
              </label>
              <label className="flex flex-1 cursor-pointer gap-2 rounded-lg border border-border p-3">
                <input
                  type="radio"
                  name="role"
                  value="seller"
                  checked={role === "seller"}
                  onChange={() => setRole("seller")}
                  className="accent-[#0f766e]"
                />
                Sell
              </label>
            </div>
          </fieldset>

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
                Create account <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-sm text-muted-foreground">
          Already a member?{" "}
          <Link href="/login" className="font-extrabold text-primary">
            Log in
          </Link>
        </p>
      </div>

      <AuthAside
        kicker="WHY BECHEDAW"
        title="A little good goes a long way."
        copy="Join neighbors across Bangladesh buying and selling pre-loved things with care."
        links={[
          {
            href: "/browse",
            label: "Explore listings",
            detail: "Find something special, already loved",
          },
          {
            href: "/become-a-seller",
            label: "Become a seller",
            detail: "Turn pre-loved things into someone’s next favorite",
          },
          {
            href: "/about",
            label: "Our story",
            detail: "Good things deserve another story",
          },
        ]}
      />
    </main>
  );
}
