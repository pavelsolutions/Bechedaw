import { ShoppingBag } from "lucide-react";

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("skeleton", className)} />;
}

export function LoadingDots({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx("inline-flex items-center gap-1", className)}
    >
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="loading-dot size-1.5 rounded-full bg-primary"
          style={{ animationDelay: `${index * 0.15}s` }}
        />
      ))}
    </span>
  );
}

export function BrandLoader({
  label = "Finding good things...",
  hint,
  compact = false,
  className,
}: {
  label?: string;
  hint?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cx(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-2" : "gap-4",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cx(
          "relative grid place-items-center",
          compact ? "size-10" : "size-16",
        )}
      >
        <span className="absolute inset-0 rounded-full border-2 border-primary/15" />
        <span className="loading-orbit absolute inset-0 rounded-full border-2 border-transparent border-r-primary/40 border-t-primary" />
        <span
          className={cx(
            "grid place-items-center rounded-full bg-secondary text-primary",
            compact ? "size-7" : "size-10",
          )}
        >
          <ShoppingBag size={compact ? 14 : 18} strokeWidth={2.2} />
        </span>
      </div>
      <div>
        <p
          className={cx(
            "font-extrabold text-primary",
            compact ? "text-xs" : "text-sm",
          )}
        >
          {label}
        </p>
        {hint ? (
          <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">
            {hint}
          </p>
        ) : null}
        <div className="mt-2 flex justify-center">
          <LoadingDots />
        </div>
      </div>
    </div>
  );
}

export function PageLoading({
  label = "Loading something good...",
  hint,
}: {
  label?: string;
  hint?: string;
}) {
  return (
    <main className="container-main grid min-h-[55vh] place-items-center py-16">
      <BrandLoader label={label} hint={hint} />
    </main>
  );
}

export function ListingCardSkeleton() {
  return (
    <article
      aria-hidden="true"
      className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-white card-shadow"
    >
      <Skeleton className="aspect-[1.18] w-full rounded-none" />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-16" />
        </div>
        <Skeleton className="mt-3 h-4 w-3/4" />
        <div className="mt-3 flex-1 space-y-2">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-4 w-20" />
        </div>
      </div>
    </article>
  );
}

export function ListingGridSkeleton({
  count = 6,
  className = "sm:grid-cols-2 xl:grid-cols-3",
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading listings"
      className={cx("grid grid-cols-1 gap-5", className)}
    >
      {Array.from({ length: count }, (_, index) => (
        <ListingCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function BrowseSkeleton({ title }: { title?: string }) {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-label="Loading listings"
      className="container-main py-12"
    >
      <div className="section-kicker">DISCOVER SOMETHING GOOD</div>
      {title ? (
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">{title}</h1>
      ) : (
        <Skeleton className="mt-3 h-10 w-64 max-w-full" />
      )}
      <Skeleton className="mt-3 h-4 w-80 max-w-full" />

      <div className="mt-8 flex flex-col gap-6 lg:flex-row">
        <aside className="h-fit w-full shrink-0 rounded-xl border border-border bg-white p-5 lg:w-60">
          <div className="mb-5 flex items-center justify-between">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-3 w-14" />
          </div>
          <div className="flex flex-col gap-5">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-11 w-full rounded-[10px]" />
              </div>
            ))}
            <div className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <div className="flex gap-2">
                <Skeleton className="h-11 flex-1 rounded-[10px]" />
                <Skeleton className="h-11 flex-1 rounded-[10px]" />
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-28" />
              <LoadingDots />
            </div>
            <Skeleton className="h-11 w-44 max-w-[45%] rounded-[10px]" />
          </div>
          <ListingGridSkeleton count={6} />
          <div className="mt-8 flex flex-col items-center gap-3">
            <Skeleton className="h-3 w-40" />
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((item) => (
                <Skeleton key={item} className="size-10 rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export function CategoryTileSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col items-center gap-3 rounded-xl border border-border bg-white px-3 py-5"
    >
      <Skeleton className="size-16 rounded-full" />
      <Skeleton className="h-3 w-16" />
      <Skeleton className="h-2.5 w-12" />
    </div>
  );
}

export function CategoryGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading categories"
      className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8"
    >
      {Array.from({ length: count }, (_, index) => (
        <CategoryTileSkeleton key={index} />
      ))}
    </div>
  );
}

export function CategoriesSkeleton() {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-label="Loading categories"
      className="container-main py-12"
    >
      <div className="section-kicker">SOMETHING FOR EVERYONE</div>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">
        Explore by category
      </h1>
      <p className="mt-2 text-muted-foreground">
        Your next great find is just around the corner.
      </p>
      <div className="mt-8">
        <CategoryGridSkeleton count={8} />
      </div>
    </main>
  );
}

export function ListingDetailSkeleton() {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-label="Loading listing"
      className="container-main py-10"
    >
      <Skeleton className="h-4 w-36" />

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-2xl" />

        <div>
          <Skeleton className="h-3 w-40" />
          <Skeleton className="mt-4 h-10 w-4/5" />
          <Skeleton className="mt-5 h-8 w-32" />
          <Skeleton className="mt-4 h-4 w-52" />

          <div className="my-7 border-y border-border py-6">
            <Skeleton className="h-5 w-36" />
            <div className="mt-4 space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-secondary p-4">
            <Skeleton className="size-12 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </div>
      </div>

      <div className="mt-12 border-t border-border pt-8">
        <Skeleton className="h-6 w-40" />
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-border bg-white p-5"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-2.5 w-20" />
                </div>
              </div>
              <div className="mt-4 space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

export function DashboardSkeleton({
  text = "Loading your dashboard...",
}: {
  text?: string;
}) {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-label={text}
      className="container-main py-10"
    >
      <div className="mb-8">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="mt-3 h-9 w-56 max-w-full" />
        <div className="mt-3 flex items-center gap-2">
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-primary">
          {text} <LoadingDots />
        </p>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="h-fit w-full shrink-0 rounded-xl border border-border bg-white p-3 lg:w-56">
          <div className="flex gap-1 overflow-hidden lg:flex-col">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <Skeleton key={item} className="h-10 min-w-24 rounded-lg" />
            ))}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="rounded-xl border border-border bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="size-9 rounded-lg" />
                </div>
                <Skeleton className="mt-5 h-7 w-24" />
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-border bg-white p-5 md:p-6">
            <div className="mb-5 flex items-center justify-between">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-8 w-24 rounded-lg" />
            </div>
            <div className="flex flex-col gap-3">
              {[1, 2, 3, 4, 5].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-lg bg-muted/60 p-3"
                >
                  <Skeleton className="size-10 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-1/2" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                  <Skeleton className="h-6 w-16 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export function CheckoutSkeleton() {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-label="Loading checkout"
      className="container-main py-12"
    >
      <div className="section-kicker">ALMOST THERE</div>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Checkout</h1>
      <div className="mt-3 flex items-center gap-2">
        <Skeleton className="h-4 w-72 max-w-full" />
        <LoadingDots />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-xl border border-border bg-white p-6">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="mt-2 h-3.5 w-64 max-w-full" />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {[1, 2].map((item) => (
              <div key={item} className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-11 w-full rounded-[10px]" />
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-24 w-full rounded-[10px]" />
          </div>
          <Skeleton className="mt-5 h-11 w-32 rounded-lg" />
        </div>

        <aside className="h-fit rounded-xl bg-secondary p-6">
          <Skeleton className="h-5 w-36" />
          <div className="mt-4 flex gap-4">
            <Skeleton className="size-24 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-6 w-24" />
          </div>
        </aside>
      </div>
    </main>
  );
}
