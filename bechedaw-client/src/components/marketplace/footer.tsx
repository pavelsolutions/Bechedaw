"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowRight, ShoppingBag } from "lucide-react";

export function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const subscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer className="bg-[#143f39] text-white">
      <div className="container-main grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr_1.5fr]">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-extrabold tracking-tight text-white"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-white">
              <ShoppingBag size={19} />
            </span>
            <span className="text-xl">
              bechedaw<span className="text-primary">.</span>
            </span>
          </Link>
          <p className="mt-5 max-w-xs leading-6 text-white/70">
            Good things deserve a second life. Buy and sell with your community,
            one great find at a time.
          </p>
        </div>

        <div>
          <h3 className="font-bold">Explore</h3>
          <div className="mt-5 flex flex-col gap-3 text-white/70">
            <Link href="/browse" className="hover:text-white">
              Browse listings
            </Link>
            <Link href="/#categories" className="hover:text-white">
              Categories
            </Link>
            <Link href="/become-a-seller" className="hover:text-white">
              Start selling
            </Link>
          </div>
        </div>

        <div>
          <h3 className="font-bold">About</h3>
          <div className="mt-5 flex flex-col gap-3 text-white/70">
            <Link href="/about" className="hover:text-white">
              Our story
            </Link>
            <Link href="/contact" className="hover:text-white">
              Contact us
            </Link>
            <Link href="/terms" className="hover:text-white">
              Terms &amp; conditions
            </Link>
          </div>
        </div>

        <div>
          <h3 className="font-bold">A little good in your inbox</h3>
          <p className="mt-4 leading-6 text-white/70">
            Get community updates and fresh finds.
          </p>
          <form onSubmit={subscribe} className="mt-4 flex">
            <input
              required
              type="email"
              aria-label="Email for newsletter"
              placeholder="Your email address"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="min-w-0 flex-1 rounded-l-lg bg-white px-3 py-3 text-foreground"
            />
            <button
              type="submit"
              aria-label="Subscribe"
              className="rounded-r-lg bg-accent px-4 text-foreground"
            >
              <ArrowRight size={18} />
            </button>
          </form>
          {subscribed ? (
            <p className="mt-2 text-xs text-white/70">Thanks for subscribing!</p>
          ) : null}
        </div>
      </div>

      <div className="container-main flex flex-wrap items-center justify-between gap-4 border-t border-white/15 py-6 text-xs text-white/65">
        <span>
          © {new Date().getFullYear()} Bechedaw.com. Made for better second lives.
        </span>
      </div>
    </footer>
  );
}
