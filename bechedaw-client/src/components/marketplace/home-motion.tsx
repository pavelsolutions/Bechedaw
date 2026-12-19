"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  HeartHandshake,
  Leaf,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";

const marqueeItems = [
  { icon: BadgeCheck, label: "Verified sellers" },
  { icon: ShieldCheck, label: "Moderated listings" },
  { icon: PackageCheck, label: "Simple checkout" },
  { icon: Star, label: "Community reviews" },
  { icon: HeartHandshake, label: "People-powered finds" },
  { icon: Sparkles, label: "Pre-loved favourites" },
];

export function HeroBanner() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="container-main pt-6">
      <div className="relative isolate overflow-hidden rounded-[32px] bg-[#173b36] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14] [background-image:radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-full bg-[#0f766e]/60 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 right-1/4 size-72 rounded-full bg-[#f5bc54]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 top-10 size-64 rounded-full border-[32px] border-white/[0.04]"
        />

        <div className="relative grid items-center gap-12 px-6 py-10 sm:px-10 md:py-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:px-14">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[.14em] text-white/90 backdrop-blur-sm">
              <Sparkles size={14} className="text-[#f5bc54]" />
              Bangladesh&apos;s community marketplace
            </span>

            <h1 className="mt-6 max-w-xl text-balance text-[42px] font-extrabold leading-[1.05] tracking-[-.055em] sm:text-5xl lg:text-[62px]">
              Good finds.
              <br />
              <span className="relative inline-block text-[#f5bc54]">
                Better stories.
                <span
                  aria-hidden="true"
                  className="absolute -bottom-2 left-1 h-2 w-2/3 rounded-full bg-white/20"
                />
              </span>
            </h1>

            <p className="mt-6 max-w-md text-[15px] leading-7 text-white/75">
              A little pre-loved, a lot to love. Discover unique finds and give
              the things you love a second life.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/browse"
                className="group inline-flex items-center gap-2 rounded-full bg-[#f5bc54] px-6 py-3.5 text-sm font-extrabold text-[#173b36] transition hover:bg-white"
              >
                Explore listings
                <ArrowRight
                  size={16}
                  className="transition group-hover:translate-x-0.5"
                />
              </Link>
              <Link
                href="/become-a-seller"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-extrabold text-white transition hover:bg-white/10"
              >
                Start selling <ArrowUpRight size={16} />
              </Link>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <div className="flex -space-x-2">
                <span className="flex size-9 items-center justify-center rounded-full border-2 border-[#173b36] bg-[#d2bba3] text-[10px] font-extrabold text-[#173b36]">
                  N
                </span>
                <span className="flex size-9 items-center justify-center rounded-full border-2 border-[#173b36] bg-[#b7d2c4] text-[10px] font-extrabold text-[#173b36]">
                  A
                </span>
                <span className="flex size-9 items-center justify-center rounded-full border-2 border-[#173b36] bg-[#e9c98a] text-[10px] font-extrabold text-[#173b36]">
                  F
                </span>
              </div>
              <div>
                <div className="flex items-center gap-1 text-[#f5bc54]">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} size={12} fill="currentColor" />
                  ))}
                </div>
                <p className="mt-1 text-xs font-semibold text-white/65">
                  Made for our community, by our community.
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={
              reduceMotion ? false : { opacity: 0, y: 28, rotate: 1.5 }
            }
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: 0.65, ease: "easeOut", delay: 0.1 }}
            className="relative mx-auto w-full max-w-[540px]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 rotate-[3deg] rounded-[34px] border border-[#f5bc54]/25"
            />

            <div className="relative overflow-hidden rounded-[28px] border-[6px] border-white/10 bg-white/5 shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/market-hero.png"
                alt="A sunlit room with thoughtfully arranged pre-loved home goods"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b211e]/55 via-transparent to-transparent" />

              <motion.div
                animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
                transition={{ duration: 5, ease: "easeInOut", repeat: Infinity }}
                className="absolute left-3 top-3 flex items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-2.5 text-[#173b36] shadow-xl backdrop-blur sm:left-4 sm:top-4"
              >
                <span className="flex size-8 items-center justify-center rounded-xl bg-secondary text-primary">
                  <BadgeCheck size={17} />
                </span>
                <div>
                  <p className="text-[11px] font-extrabold leading-none">
                    Verified sellers
                  </p>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Trusted community
                  </p>
                </div>
              </motion.div>

              <motion.div
                animate={reduceMotion ? undefined : { y: [0, 6, 0] }}
                transition={{
                  duration: 6,
                  ease: "easeInOut",
                  repeat: Infinity,
                  delay: 0.4,
                }}
                className="absolute bottom-3 right-3 flex items-center gap-2.5 rounded-2xl bg-[#173b36]/90 px-3.5 py-2.5 text-white shadow-xl ring-1 ring-white/15 backdrop-blur sm:bottom-4 sm:right-4"
              >
                <div className="flex items-center gap-0.5 text-[#f5bc54]">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} size={11} fill="currentColor" />
                  ))}
                </div>
                <p className="text-[11px] font-extrabold">
                  Real community reviews
                </p>
              </motion.div>
            </div>

            <motion.div
              aria-hidden="true"
              animate={reduceMotion ? undefined : { rotate: [0, 8, 0] }}
              transition={{ duration: 8, ease: "easeInOut", repeat: Infinity }}
              className="absolute -bottom-4 -left-3 hidden size-20 flex-col items-center justify-center rounded-full bg-[#f5bc54] text-center text-[#173b36] shadow-xl ring-4 ring-[#173b36] sm:flex"
            >
              <Sparkles size={16} />
              <span className="mt-0.5 text-[9px] font-extrabold uppercase leading-tight tracking-wide">
                Second
                <br />
                life
              </span>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export function HomeTrustMarquee() {
  const reduceMotion = useReducedMotion();

  const items = (duplicate: boolean) => (
    <div
      aria-hidden={duplicate || undefined}
      className="flex shrink-0 items-center gap-8 pr-8"
    >
      {marqueeItems.map(({ icon: Icon, label }) => (
        <span
          key={`${duplicate ? "dup-" : ""}${label}`}
          className="inline-flex items-center gap-2 whitespace-nowrap text-[11px] font-extrabold uppercase tracking-[.16em] text-white/85"
        >
          <Icon size={15} className="text-[#f5bc54]" />
          {label}
          <span className="ml-5 size-1 rounded-full bg-white/30" />
        </span>
      ))}
    </div>
  );

  return (
    <section
      className="mt-8 overflow-hidden border-y border-[#0f2a27] bg-[#173b36] py-4"
      aria-label="Marketplace highlights"
    >
      {reduceMotion ? (
        <div className="container-main flex flex-wrap justify-center gap-x-8 gap-y-2">
          {marqueeItems.map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.16em] text-white/85"
            >
              <Icon size={15} className="text-[#f5bc54]" />
              {label}
            </span>
          ))}
        </div>
      ) : (
        <motion.div
          className="flex w-max"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 30, ease: "linear", repeat: Infinity }}
        >
          {items(false)}
          {items(true)}
        </motion.div>
      )}
    </section>
  );
}

export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, ease: "easeOut", delay }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.08 } },
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className ? `h-full ${className}` : "h-full"}
      variants={{
        hidden: { opacity: 0, y: 22, scale: 0.98 },
        show: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.45, ease: "easeOut" },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

function AnimatedNumber({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) =>
    Math.round(latest).toLocaleString("en-US"),
  );

  useEffect(() => {
    if (!inView) return;
    if (reduceMotion) {
      count.set(value);
      return;
    }
    const controls = animate(count, value, {
      duration: 1.4,
      ease: "easeOut",
    });
    return () => controls.stop();
  }, [count, inView, reduceMotion, value]);

  return (
    <motion.span ref={ref} aria-label={String(value)}>
      {rounded}
    </motion.span>
  );
}

const impactPoints = [
  {
    icon: Leaf,
    title: "A lighter footprint",
    text: "Every pre-loved find keeps useful things in circulation and out of landfills.",
  },
  {
    icon: Users,
    title: "Neighbours helping neighbours",
    text: "Meet people nearby and support local sellers turning old favourites into new homes.",
  },
  {
    icon: Sparkles,
    title: "One-of-a-kind gems",
    text: "Unique pieces with stories, character and a much friendlier price tag.",
  },
];

export function HomeImpactSection({
  listings,
  categories,
  sellers,
}: {
  listings: number;
  categories: number;
  sellers: number;
}) {
  const reduceMotion = useReducedMotion();
  const stats = [
    { label: "Live listings", value: listings, accent: true },
    { label: "Categories to explore", value: categories, accent: false },
    { label: "Community sellers", value: sellers, accent: false },
  ];

  return (
    <section className="container-main py-16 md:py-24">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 36 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative isolate overflow-hidden rounded-[32px] border border-[#efe2c4] bg-[#fbf6ea] px-7 py-12 md:px-12 md:py-14"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(#d9c9a3_1px,transparent_1px)] [background-size:22px_22px]"
        />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-[#f5bc54]/35 blur-2xl"
          animate={reduceMotion ? undefined : { y: [0, 18, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 9, ease: "easeInOut", repeat: Infinity }}
        />

        <div className="relative grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#e7d6ae] bg-white/70 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.18em] text-[#8a6a1f]">
              <Leaf size={13} /> Good for your wallet, good for the planet
            </span>
            <h2 className="mt-4 max-w-xl text-balance text-3xl font-extrabold leading-tight tracking-tight text-[#173b36] md:text-[42px]">
              A marketplace with a{" "}
              <span className="relative inline-block">
                lighter footprint.
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1 left-0 h-2 w-full rounded-full bg-[#f5bc54]/70"
                />
              </span>
            </h2>
            <p className="mt-5 max-w-lg leading-7 text-[#5d6b5f]">
              Bechedaw is powered by people who would rather pass something on
              than throw it away. Here is the community in motion.
            </p>

            <div className="mt-9 flex flex-wrap items-end gap-3">
              {stats.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{
                    duration: 0.45,
                    ease: "easeOut",
                    delay: 0.15 + index * 0.1,
                  }}
                  className={`min-w-[136px] flex-1 rounded-2xl border px-4 py-4 ${
                    stat.accent
                      ? "-rotate-2 border-[#e7b54b] bg-[#f5bc54] text-[#173b36]"
                      : index === 1
                        ? "rotate-1 border-[#e6e0d0] bg-white text-[#173b36]"
                        : "-rotate-1 border-[#e6e0d0] bg-white text-[#173b36]"
                  }`}
                >
                  <div className="text-3xl font-extrabold tracking-tight">
                    <AnimatedNumber value={stat.value} />
                  </div>
                  <div
                    className={`mt-1 text-[11px] font-bold leading-4 ${
                      stat.accent ? "text-[#173b36]/70" : "text-muted-foreground"
                    }`}
                  >
                    {stat.label}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="grid gap-3">
            {impactPoints.map((point, index) => (
              <motion.div
                key={point.title}
                initial={reduceMotion ? false : { opacity: 0, x: 28 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{
                  duration: 0.45,
                  ease: "easeOut",
                  delay: 0.1 + index * 0.1,
                }}
                whileHover={reduceMotion ? undefined : { x: 6 }}
                className={`flex items-start gap-4 rounded-2xl border border-[#eae0c9] bg-white p-4 shadow-[0_18px_40px_-32px_rgba(23,59,54,0.5)] ${
                  index === 1 ? "lg:ml-8" : ""
                }`}
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#173b36] text-[#f5bc54]">
                  <point.icon size={19} />
                </span>
                <div>
                  <h3 className="font-extrabold text-[#173b36]">
                    {point.title}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {point.text}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
