"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CircleDollarSign,
  HeartHandshake,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserRoundPlus,
} from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import { ListingCard } from "@/components/marketplace/listing-card";
import type { Category, Listing } from "@/lib/types";

const steps = [
  {
    icon: UserRoundPlus,
    title: "Create an account",
    text: "Join a community that loves a good find.",
  },
  {
    icon: Search,
    title: "List or browse",
    text: "Find something special or give an item a new home.",
  },
  {
    icon: BadgeCheck,
    title: "Make it happen",
    text: "Connect and complete your transaction with ease.",
  },
  {
    icon: PackageCheck,
    title: "Enjoy & review",
    text: "Receive your item and share your experience.",
  },
];

const benefits = [
  [BadgeCheck, "Verified sellers", "A community built on trust."],
  [ShieldCheck, "Moderated listings", "Thoughtfully reviewed finds."],
  [CircleDollarSign, "Simple payments", "A smoother way to transact."],
  [HeartHandshake, "Community reviews", "Real stories from real people."],
] as const;

const testimonials = [
  {
    name: "Ayesha Khan",
    rating: 5,
    comment:
      "A lovely find and a really smooth experience. Exactly as described!",
  },
  {
    name: "Sami Hasan",
    rating: 5,
    comment:
      "Friendly seller, quick communication, and the item was in great shape.",
  },
  {
    name: "Maliha Rahman",
    rating: 4,
    comment: "Such a thoughtful way to shop. I will definitely be back.",
  },
];

export default function Home() {
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [categories, setCategories] = useState<Category[] | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetch(`${API_BASE_URL}/categories`)
        .then((response) => (response.ok ? response.json() : null))
        .catch(() => null),
      fetch(`${API_BASE_URL}/listings?limit=100`)
        .then((response) => (response.ok ? response.json() : null))
        .catch(() => null),
    ]).then(([categoryResult, listingResult]) => {
      if (cancelled) return;
      setCategories(
        Array.isArray(categoryResult?.data) ? categoryResult.data : [],
      );
      setListings(
        Array.isArray(listingResult?.data) ? listingResult.data : [],
      );
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const categoryNames = new Map<string, string>();
  const categoryCounts = new Map<string, number>();
  for (const category of categories ?? []) {
    categoryNames.set(String(category._id), category.name);
  }
  for (const listing of listings ?? []) {
    if (!listing.categoryId) continue;
    const key = String(listing.categoryId);
    categoryCounts.set(key, (categoryCounts.get(key) ?? 0) + 1);
  }

  const featured = listings
    ? [...listings]
        .sort(
          (a, b) =>
            Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)),
        )
        .slice(0, 4)
    : null;

  return (
    <main>
      <section className="container-main pt-6">
        <div className="relative isolate overflow-hidden rounded-[22px] bg-[#e1eee6] md:min-h-[480px]">
          <div className="absolute inset-0 md:left-[38%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/market-hero.png"
              alt="A sunlit room with thoughtfully arranged pre-loved home goods"
              className="size-full object-cover"
            />
            <div className="absolute inset-0 bg-[#e1eee6]/85 md:bg-transparent md:bg-gradient-to-r md:from-[#e1eee6] md:via-[#e1eee6]/70 md:to-transparent" />
          </div>

          <div className="hero-enter relative flex min-h-[470px] max-w-2xl flex-col items-start justify-center px-7 py-14 md:px-14 lg:px-16">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/75 px-3 py-2 text-[10px] font-extrabold uppercase tracking-[.13em] text-primary">
              <Sparkles size={14} /> Bangladesh&apos;s community marketplace
            </div>
            <h1 className="max-w-xl text-balance text-[42px] font-extrabold leading-[1.12] tracking-[-.055em] sm:text-5xl lg:text-[58px]">
              Good finds.
              <br />
              <span className="text-primary">Better stories.</span>
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-7 text-[#536c62]">
              A little pre-loved, a lot to love. Discover unique finds and give
              the things you love a second life.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/browse" className="btn-primary">
                Explore listings <ArrowRight size={16} />
              </Link>
              <Link href="/become-a-seller" className="btn-outline">
                Start selling <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className="mt-9 flex items-center gap-3 text-xs font-semibold text-[#536c62]">
              <div className="flex -space-x-2">
                <span className="flex size-8 items-center justify-center rounded-full border-2 border-[#e1eee6] bg-[#d2bba3] text-[10px] text-foreground">
                  N
                </span>
                <span className="flex size-8 items-center justify-center rounded-full border-2 border-[#e1eee6] bg-[#b7d2c4] text-[10px] text-foreground">
                  A
                </span>
                <span className="flex size-8 items-center justify-center rounded-full border-2 border-[#e1eee6] bg-[#e9c98a] text-[10px] text-foreground">
                  F
                </span>
              </div>
              <span>Made for our community, by our community.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="container-main py-16 md:py-20">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="section-kicker">A FEW OF OUR FAVORITES</div>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              Featured finds
            </h2>
            <p className="mt-2 text-muted-foreground">
              Great things are waiting for their next chapter.
            </p>
          </div>
          <Link
            href="/browse"
            className="flex items-center gap-2 text-sm font-extrabold text-primary"
          >
            View all listings <ArrowRight size={16} />
          </Link>
        </div>

        {featured === null ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="h-80 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : featured.length ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((listing) => (
              <ListingCard
                key={listing._id}
                listing={listing}
                categoryName={
                  listing.categoryId
                    ? categoryNames.get(String(listing.categoryId))
                    : undefined
                }
              />
            ))}
          </div>
        ) : (
          <p className="rounded-xl bg-muted p-8">
            No featured listings yet. Check back soon.
          </p>
        )}
      </section>

      <section id="categories" className="bg-[#f0f5ef] py-16 md:py-20">
        <div className="container-main">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="section-kicker">SOMETHING FOR EVERYONE</div>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
                Explore by category
              </h2>
              <p className="mt-2 text-muted-foreground">
                Your next great find is just around the corner.
              </p>
            </div>
            <Link
              href="/browse"
              className="flex items-center gap-2 text-sm font-extrabold text-primary"
            >
              Browse everything <ArrowRight size={16} />
            </Link>
          </div>

          {categories === null ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                <div key={item} className="h-36 animate-pulse rounded-xl bg-white" />
              ))}
            </div>
          ) : categories.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
              {categories.map((category) => (
                <Link
                  key={category._id}
                  href={`/categories/${category.slug ?? category._id}`}
                  className="group flex flex-col items-center gap-3 rounded-xl bg-white px-3 py-5 text-center transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex size-16 items-center justify-center overflow-hidden rounded-full bg-muted">
                    {category.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={category.image}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      <span className="text-lg font-extrabold text-primary">
                        {category.name.charAt(0)}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold">{category.name}</h3>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {categoryCounts.get(String(category._id)) ?? 0} listings
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-white p-8 text-center text-sm text-muted-foreground">
              No categories are available yet. Check back soon.
            </p>
          )}
        </div>
      </section>

      <section className="container-main py-16 md:py-20">
        <div className="text-center">
          <div className="section-kicker">SIMPLE AS THAT</div>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
            Good things go around
          </h2>
          <p className="mt-2 text-muted-foreground">
            Buying and selling pre-loved has never felt this good.
          </p>
        </div>
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: Icon, title, text }, index) => (
            <div key={title} className="text-center">
              <div className="relative mx-auto flex size-16 items-center justify-center rounded-2xl bg-secondary text-primary">
                <Icon size={25} />
                <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-accent text-[10px] font-extrabold text-foreground">
                  {index + 1}
                </span>
              </div>
              <h3 className="mt-5 font-extrabold">{title}</h3>
              <p className="mx-auto mt-2 max-w-[220px] text-sm leading-6 text-muted-foreground">
                {text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#e8f2eb] py-16">
        <div className="container-main grid items-center gap-12 lg:grid-cols-2">
          <div>
            <div className="section-kicker">A BETTER WAY TO BUY &amp; SELL</div>
            <h2 className="mt-3 max-w-lg text-balance text-3xl font-extrabold leading-tight tracking-tight md:text-4xl">
              More than a marketplace. A community.
            </h2>
            <p className="mt-4 max-w-lg leading-7 text-muted-foreground">
              We believe the best things don&apos;t have to be brand new.
              Bechedaw brings people together to find value in what&apos;s
              already here.
            </p>
            <Link
              href="/about"
              className="mt-6 inline-flex items-center gap-2 font-extrabold text-primary"
            >
              Get to know us <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {benefits.map(([Icon, title, text]) => (
              <div key={title} className="rounded-xl bg-white p-5">
                <Icon className="text-primary" size={22} />
                <h3 className="mt-3 font-extrabold">{title}</h3>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-main py-16 md:py-20">
        <div className="text-center">
          <div className="section-kicker">KIND WORDS, GOOD FINDS</div>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
            Loved by the community
          </h2>
        </div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {testimonials.map((testimonial) => (
            <div
              key={testimonial.name}
              className="rounded-xl border border-border bg-white p-6"
            >
              <div className="flex gap-1 text-[#cf941e]">
                {Array.from({ length: testimonial.rating }).map((_, index) => (
                  <Star key={index} size={14} fill="currentColor" />
                ))}
              </div>
              <p className="mt-4 min-h-16 leading-6 text-foreground">
                “{testimonial.comment}”
              </p>
              <p className="mt-5 text-sm font-extrabold">{testimonial.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Bechedaw community member
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-main pb-16">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-primary px-8 py-10 text-white md:px-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-white/70">
              READY FOR A FRESH START?
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              Your things have more stories to tell.
            </h2>
            <p className="mt-2 text-white/75">
              Turn your pre-loved items into someone else&apos;s perfect find.
            </p>
          </div>
          <Link
            href="/become-a-seller"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-extrabold text-primary"
          >
            Start selling <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </main>
  );
}
