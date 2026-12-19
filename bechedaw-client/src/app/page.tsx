"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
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
import {
  HeroBanner,
  HomeImpactSection,
  HomeTrustMarquee,
  Reveal,
  StaggerGrid,
  StaggerItem,
} from "@/components/marketplace/home-motion";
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
    tone: "bg-[#d2bba3]",
  },
  {
    name: "Sami Hasan",
    rating: 5,
    comment:
      "Friendly seller, quick communication, and the item was in great shape.",
    tone: "bg-[#b7d2c4]",
  },
  {
    name: "Maliha Rahman",
    rating: 4,
    comment: "Such a thoughtful way to shop. I will definitely be back.",
    tone: "bg-[#e9c98a]",
  },
];

export default function Home() {
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [totalListings, setTotalListings] = useState(0);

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
      const total = Number(listingResult?.pagination?.total);
      setTotalListings(
        Number.isFinite(total)
          ? total
          : Array.isArray(listingResult?.data)
            ? listingResult.data.length
            : 0,
      );
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const categoryNames = new Map<string, string>();
  const categoryCounts = new Map<string, number>();
  const categoryListingImages = new Map<string, string>();
  for (const category of categories ?? []) {
    categoryNames.set(String(category._id), category.name);
  }
  for (const listing of listings ?? []) {
    if (!listing.categoryId) continue;
    const key = String(listing.categoryId);
    categoryCounts.set(key, (categoryCounts.get(key) ?? 0) + 1);
    const image = listing.images?.find((value) => Boolean(value));
    if (image && !categoryListingImages.has(key)) {
      categoryListingImages.set(key, image);
    }
  }

  const featured = listings
    ? [...listings]
        .sort(
          (a, b) =>
            Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)),
        )
        .slice(0, 4)
    : null;

  const featuredIds = new Set((featured ?? []).map((listing) => listing._id));
  const fresh = listings
    ? [...listings]
        .sort(
          (a, b) =>
            new Date(b.createdAt ?? 0).getTime() -
            new Date(a.createdAt ?? 0).getTime(),
        )
        .filter((listing) => !featuredIds.has(listing._id))
        .slice(0, 4)
    : null;
  const freshFinds =
    fresh && fresh.length
      ? fresh
      : listings
        ? [...listings]
            .sort(
              (a, b) =>
                new Date(b.createdAt ?? 0).getTime() -
                new Date(a.createdAt ?? 0).getTime(),
            )
            .slice(0, 4)
        : null;

  const sellerCount = new Set(
    (listings ?? [])
      .map((listing) => listing.sellerId)
      .filter((value): value is string => Boolean(value)),
  ).size;

  return (
    <main className="overflow-hidden">
      <HeroBanner />

      <HomeTrustMarquee />

      {/* Featured shelf */}
      <section className="container-main relative py-16 md:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-4 right-0 hidden select-none text-[120px] font-extrabold leading-none tracking-tighter text-primary/[0.045] lg:block"
        >
          FEATURED
        </div>
        <Reveal className="relative mb-10 flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5">
              <Sparkles size={13} className="text-primary" />
              <span className="section-kicker">A few of our favorites</span>
            </div>
            <h2 className="mt-4 text-4xl font-extrabold tracking-tight md:text-[42px]">
              Featured finds
            </h2>
            <p className="mt-3 text-muted-foreground">
              Great things are waiting for their next chapter.
            </p>
          </div>
          <Link
            href="/browse"
            className="group inline-flex items-center gap-2 rounded-full border border-primary/20 px-5 py-2.5 text-sm font-extrabold text-primary transition hover:bg-secondary"
          >
            View all listings
            <ArrowRight
              size={16}
              className="transition group-hover:translate-x-0.5"
            />
          </Link>
        </Reveal>

        {featured === null ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-80 animate-pulse rounded-xl bg-muted"
              />
            ))}
          </div>
        ) : featured.length ? (
          <StaggerGrid className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((listing, index) => (
              <StaggerItem
                key={listing._id}
                className={index % 2 === 1 ? "lg:mt-8" : undefined}
              >
                <ListingCard
                  listing={listing}
                  categoryName={
                    listing.categoryId
                      ? categoryNames.get(String(listing.categoryId))
                      : undefined
                  }
                />
              </StaggerItem>
            ))}
          </StaggerGrid>
        ) : (
          <p className="rounded-xl bg-muted p-8">
            No featured listings yet. Check back soon.
          </p>
        )}
      </section>

      {/* Fresh finds — split editorial panel */}
      <section className="container-main pb-16 md:pb-24">
        <div className="overflow-hidden rounded-[32px] border border-border bg-white card-shadow">
          <div className="grid lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.6fr)]">
            <Reveal className="relative flex flex-col justify-between gap-10 overflow-hidden bg-[#173b36] p-8 text-white md:p-10">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 top-8 size-48 rounded-full border-[28px] border-white/[0.05]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -left-10 size-52 rounded-full bg-[#f5bc54]/10 blur-2xl"
              />
              <div className="relative">
                <span className="text-[11px] font-extrabold uppercase tracking-[.18em] text-[#f5bc54]">
                  Just landed
                </span>
                <h2 className="mt-4 text-balance text-3xl font-extrabold leading-tight tracking-tight md:text-[36px]">
                  Fresh finds this week
                </h2>
                <p className="mt-4 max-w-xs text-sm leading-6 text-white/70">
                  Newly listed treasures from sellers across the community.
                </p>
              </div>
              <div className="relative">
                <Link
                  href="/browse"
                  className="group inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-[#173b36] transition hover:bg-[#f5bc54]"
                >
                  Explore all finds
                  <ArrowRight
                    size={16}
                    className="transition group-hover:translate-x-0.5"
                  />
                </Link>
              </div>
            </Reveal>

            <div className="p-5 md:p-7">
              {freshFinds === null ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {[1, 2, 3, 4].map((item) => (
                    <div
                      key={item}
                      className="h-80 animate-pulse rounded-xl bg-muted"
                    />
                  ))}
                </div>
              ) : freshFinds.length ? (
                <StaggerGrid className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {freshFinds.map((listing) => (
                    <StaggerItem key={listing._id}>
                      <ListingCard
                        listing={listing}
                        categoryName={
                          listing.categoryId
                            ? categoryNames.get(String(listing.categoryId))
                            : undefined
                        }
                      />
                    </StaggerItem>
                  ))}
                </StaggerGrid>
              ) : (
                <p className="grid h-full min-h-52 place-items-center rounded-2xl bg-muted p-8 text-center text-sm text-muted-foreground">
                  Nothing new just yet. Check back soon for fresh finds.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Categories — image-forward covers */}
      <section id="categories" className="bg-[#f3efe6] py-16 md:py-24">
        <div className="container-main">
          <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-xl">
              <div className="section-kicker">SOMETHING FOR EVERYONE</div>
              <h2 className="mt-3 text-4xl font-extrabold tracking-tight md:text-[42px]">
                Explore by category
              </h2>
              <p className="mt-3 text-muted-foreground">
                Your next great find is just around the corner.
              </p>
            </div>
            <Link
              href="/browse"
              className="group inline-flex items-center gap-2 rounded-full border border-[#173b36]/15 px-5 py-2.5 text-sm font-extrabold text-[#173b36] transition hover:bg-white"
            >
              Browse everything
              <ArrowRight
                size={16}
                className="transition group-hover:translate-x-0.5"
              />
            </Link>
          </Reveal>

          {categories === null ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                <div
                  key={item}
                  className="aspect-[4/5] animate-pulse rounded-[24px] bg-white"
                />
              ))}
            </div>
          ) : categories.length ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {categories.map((category) => {
                const categoryImage =
                  category.image ||
                  categoryListingImages.get(String(category._id));
                const count =
                  categoryCounts.get(String(category._id)) ?? 0;
                return (
                  <Link
                    key={category._id}
                    href={`/categories/${category.slug ?? category._id}`}
                    className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[24px] bg-[#173b36] p-5 text-white"
                  >
                    {categoryImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={categoryImage}
                        alt={category.name}
                        className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-110"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="absolute -right-3 top-2 select-none text-[120px] font-extrabold leading-none text-white/10"
                      >
                        {category.name.charAt(0)}
                      </span>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b211e]/95 via-[#0b211e]/35 to-transparent" />
                    <span className="absolute left-4 top-4 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
                      {count} {count === 1 ? "listing" : "listings"}
                    </span>
                    <div className="relative">
                      <h3 className="text-lg font-extrabold leading-tight">
                        {category.name}
                      </h3>
                      {category.description ? (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-white/70">
                          {category.description}
                        </p>
                      ) : null}
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#f5bc54]">
                        Discover
                        <ArrowRight
                          size={13}
                          className="transition group-hover:translate-x-0.5"
                        />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="rounded-2xl bg-white p-8 text-center text-sm text-muted-foreground">
              No categories are available yet. Check back soon.
            </p>
          )}
        </div>
      </section>

      {/* Steps — staggered journey cards */}
      <section className="container-main py-16 md:py-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <div className="section-kicker">SIMPLE AS THAT</div>
          <h2 className="mt-3 text-4xl font-extrabold tracking-tight md:text-[42px]">
            Good things go around
          </h2>
          <p className="mt-3 text-muted-foreground">
            Buying and selling pre-loved has never felt this good.
          </p>
        </Reveal>
        <div className="relative mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 top-10 hidden border-t-2 border-dashed border-primary/15 lg:block"
          />
          {steps.map(({ icon: Icon, title, text }, index) => (
            <Reveal
              key={title}
              delay={index * 0.08}
              className={index % 2 === 1 ? "lg:mt-12" : undefined}
            >
              <div className="group relative h-full rounded-3xl border border-border bg-white p-6 shadow-[0_22px_45px_-34px_rgba(15,118,110,0.55)] transition duration-300 hover:-translate-y-1 hover:border-primary/30">
                <div className="flex items-center justify-between">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary transition group-hover:bg-primary group-hover:text-white">
                    <Icon size={22} />
                  </span>
                  <span className="text-4xl font-extrabold tracking-tighter text-primary/15">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-6 font-extrabold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {text}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Benefits — dark community panel */}
      <section className="relative overflow-hidden bg-[#173b36] py-16 text-white md:py-24">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full border-[42px] border-white/[0.04]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/4 size-72 rounded-full bg-[#f5bc54]/10 blur-3xl"
        />
        <div className="container-main relative grid items-center gap-12 lg:grid-cols-[1fr_1.05fr]">
          <Reveal>
            <div className="section-kicker text-[#f5bc54]">
              A BETTER WAY TO BUY &amp; SELL
            </div>
            <h2 className="mt-4 max-w-lg text-balance text-4xl font-extrabold leading-tight tracking-tight md:text-[42px]">
              More than a marketplace.{" "}
              <span className="text-[#f5bc54]">A community.</span>
            </h2>
            <p className="mt-5 max-w-lg leading-7 text-white/70">
              We believe the best things don&apos;t have to be brand new.
              Bechedaw brings people together to find value in what&apos;s
              already here.
            </p>
            <Link
              href="/about"
              className="group mt-8 inline-flex items-center gap-2 rounded-full bg-[#f5bc54] px-5 py-3 text-sm font-extrabold text-[#173b36] transition hover:bg-white"
            >
              Get to know us
              <ArrowRight
                size={16}
                className="transition group-hover:translate-x-0.5"
              />
            </Link>
          </Reveal>

          <div className="flex flex-col gap-3">
            {benefits.map(([Icon, title, text], index) => (
              <Reveal key={title} delay={index * 0.08}>
                <div className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-4 transition hover:border-white/20 hover:bg-white/[0.1]">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#f5bc54]/15 text-[#f5bc54]">
                    <Icon size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-extrabold">{title}</h3>
                    <p className="mt-0.5 text-xs leading-5 text-white/65">
                      {text}
                    </p>
                  </div>
                  <span className="hidden text-xs font-extrabold tracking-widest text-white/25 sm:block">
                    0{index + 1}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <HomeImpactSection
        listings={totalListings}
        categories={categories?.length ?? 0}
        sellers={sellerCount}
      />

      {/* Testimonials */}
      <section className="container-main pb-16 md:pb-24">
        <Reveal className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-xl">
            <div className="section-kicker">KIND WORDS, GOOD FINDS</div>
            <h2 className="mt-3 text-4xl font-extrabold tracking-tight md:text-[42px]">
              Loved by the community
            </h2>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-border bg-white px-4 py-2 text-[#cf941e]">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star key={star} size={14} fill="currentColor" />
            ))}
            <span className="ml-2 text-xs font-extrabold text-foreground">
              Community loved
            </span>
          </div>
        </Reveal>
        <StaggerGrid className="mt-10 grid items-start gap-5 md:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <StaggerItem
              key={testimonial.name}
              className={index === 1 ? "md:mt-10" : undefined}
            >
              <div className="relative flex h-full flex-col rounded-[26px] border border-border bg-white p-7 shadow-[0_22px_45px_-38px_rgba(23,59,54,0.6)]">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-6 top-2 select-none text-7xl font-extrabold leading-none text-primary/10"
                >
                  &rdquo;
                </span>
                <div className="flex gap-1 text-[#cf941e]">
                  {Array.from({ length: testimonial.rating }).map((_, star) => (
                    <Star key={star} size={14} fill="currentColor" />
                  ))}
                </div>
                <p className="mt-5 min-h-20 text-[15px] leading-7 text-foreground">
                  &ldquo;{testimonial.comment}&rdquo;
                </p>
                <div className="mt-6 flex items-center gap-3 border-t border-border pt-5">
                  <span
                    className={`flex size-10 items-center justify-center rounded-full text-xs font-extrabold text-foreground ${testimonial.tone}`}
                  >
                    {testimonial.name
                      .split(" ")
                      .map((part) => part.charAt(0))
                      .join("")}
                  </span>
                  <div>
                    <p className="text-sm font-extrabold">{testimonial.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Bechedaw community member
                    </p>
                  </div>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* CTA */}
      <section className="container-main pb-16 md:pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-[32px] bg-[#f5bc54] px-7 py-12 md:px-12 md:py-14">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full border-[34px] border-[#173b36]/[0.07]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 left-1/3 size-56 rounded-full bg-white/25 blur-2xl"
            />
            <div className="relative flex flex-wrap items-center justify-between gap-8">
              <div className="max-w-xl">
                <p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-[#173b36]/60">
                  READY FOR A FRESH START?
                </p>
                <h2 className="mt-3 text-balance text-3xl font-extrabold leading-tight tracking-tight text-[#173b36] md:text-[40px]">
                  Your things have more stories to tell.
                </h2>
                <p className="mt-3 text-[#173b36]/70">
                  Turn your pre-loved items into someone else&apos;s perfect
                  find.
                </p>
              </div>
              <Link
                href="/become-a-seller"
                className="group inline-flex items-center gap-3 rounded-full bg-[#173b36] py-2 pl-6 pr-2 font-extrabold text-white transition hover:bg-[#0f2a27]"
              >
                Start selling
                <span className="flex size-10 items-center justify-center rounded-full bg-white text-[#173b36] transition group-hover:translate-x-0.5">
                  <ArrowRight size={17} />
                </span>
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
