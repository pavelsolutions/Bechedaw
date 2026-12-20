"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import { ListingCard } from "@/components/marketplace/listing-card";
import {
  ListingGridSkeleton,
  LoadingDots,
} from "@/components/marketplace/loading";
import type { Category, Listing } from "@/lib/types";
import { toast } from "@/components/ui/toast";

type Filters = {
  q: string;
  category: string;
  condition: string;
  location: string;
  min: string;
  max: string;
  sort: string;
  page: string;
};

const emptyFilters: Filters = {
  q: "",
  category: "",
  condition: "",
  location: "",
  min: "",
  max: "",
  sort: "",
  page: "1",
};

const conditions = [
  { value: "new", label: "New" },
  { value: "like-new", label: "Like new" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
];

const locations = ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna"];

const PAGE_SIZE = 6;

type PageItem = number | "ellipsis-left" | "ellipsis-right";

function getPageItems(current: number, total: number): PageItem[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  if (current <= 4) {
    return [1, 2, 3, 4, 5, "ellipsis-right", total];
  }
  if (current >= total - 3) {
    return [1, "ellipsis-left", total - 4, total - 3, total - 2, total - 1, total];
  }
  return [1, "ellipsis-left", current - 1, current, current + 1, "ellipsis-right", total];
}

const sortMap: Record<string, string> = {
  low: "priceAsc",
  high: "priceDesc",
  popular: "popularity",
};

function parseFilters(params: URLSearchParams): Filters {
  return {
    q: params.get("q") || "",
    category: params.get("category") || "",
    condition: params.get("condition") || "",
    location: params.get("location") || "",
    min: params.get("min") || "",
    max: params.get("max") || "",
    sort: params.get("sort") || "",
    page: params.get("page") || "1",
  };
}

function sameFilters(a: Filters, b: Filters): boolean {
  return (
    a.q === b.q &&
    a.category === b.category &&
    a.condition === b.condition &&
    a.location === b.location &&
    a.min === b.min &&
    a.max === b.max &&
    a.sort === b.sort &&
    a.page === b.page
  );
}

function buildUrlQuery(filters: Filters, includeCategory: boolean): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (includeCategory && filters.category) params.set("category", filters.category);
  if (filters.condition) params.set("condition", filters.condition);
  if (filters.location) params.set("location", filters.location);
  if (filters.min) params.set("min", filters.min);
  if (filters.max) params.set("max", filters.max);
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.page && filters.page !== "1") params.set("page", filters.page);
  return params.toString();
}

type BrowseViewProps = {
  basePath?: string;
  fixedCategory?: Category;
};

export function BrowseView({
  basePath = "/browse",
  fixedCategory,
}: BrowseViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchParamsKey = searchParams.toString();

  const [filters, setFilters] = useState<Filters>(() =>
    parseFilters(new URLSearchParams(searchParamsKey)),
  );
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const parsed = parseFilters(new URLSearchParams(searchParamsKey));
    setFilters((current) => (sameFilters(current, parsed) ? current : parsed));
  }, [searchParamsKey]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/categories`)
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null)
      .then((result) => {
        if (cancelled) return;
        setCategories(Array.isArray(result?.data) ? result.data : []);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (categories === null) return;
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      const query = buildUrlQuery(filters, !fixedCategory);
      if (typeof window !== "undefined") {
        const current = window.location.search.replace(/^\?/, "");
        if (query !== current) {
          router.replace(`${basePath}${query ? `?${query}` : ""}`, {
            scroll: false,
          });
        }
      }

      const apiParams = new URLSearchParams({
        page: filters.page || "1",
        limit: String(PAGE_SIZE),
        sort: sortMap[filters.sort] ?? "newest",
      });

      if (filters.q.trim()) apiParams.set("search", filters.q.trim());

      let categoryId: string | undefined;
      if (fixedCategory) {
        categoryId = fixedCategory._id;
      } else if (filters.category) {
        const match = categories.find(
          (category) =>
            category.slug === filters.category ||
            category._id === filters.category,
        );
        if (!match) {
          setListings([]);
          setTotal(0);
          setTotalPages(1);
          setError("");
          setLoading(false);
          setLoaded(true);
          return;
        }
        categoryId = match._id;
      }
      if (categoryId) apiParams.set("categoryId", categoryId);
      if (filters.condition) apiParams.set("condition", filters.condition);
      if (filters.location) apiParams.set("location", filters.location);

      if (filters.min !== "") {
        const min = Number(filters.min);
        if (Number.isFinite(min) && min >= 0) {
          apiParams.set("minPrice", String(Math.trunc(min)));
        }
      }
      if (filters.max !== "") {
        const max = Number(filters.max);
        if (Number.isFinite(max) && max >= 0) {
          apiParams.set("maxPrice", String(Math.trunc(max)));
        }
      }

      setLoading(true);
      try {
        const response = await fetch(
          `${API_BASE_URL}/listings?${apiParams.toString()}`,
        );
        const result = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok) {
          const message =
            result?.error?.message || "Could not load listings.";
          setError(message);
          toast.add({
            id: "browse-load-error",
            title: "Listings not loaded",
            description: message,
            type: "error",
          });
          setListings([]);
          setTotal(0);
          setTotalPages(1);
        } else {
          const items = Array.isArray(result?.data) ? result.data : [];
          const nextTotal = result?.pagination?.total ?? items.length;
          const nextTotalPages = Math.max(1, result?.pagination?.totalPages || 1);
          setListings(items);
          setTotal(nextTotal);
          setTotalPages(nextTotalPages);
          setError("");
          toast.close("browse-load-error");

          const requestedPage = Number(filters.page || "1");
          if (Number.isFinite(requestedPage) && requestedPage > nextTotalPages) {
            setFilters((current) => ({
              ...current,
              page: String(nextTotalPages),
            }));
          }
        }
      } catch {
        if (cancelled) return;
        setError("Could not load listings.");
        toast.add({
          id: "browse-load-error",
          title: "Listings not loaded",
          description: "Could not load listings. Please try again.",
          type: "error",
        });
        setListings([]);
        setTotal(0);
        setTotalPages(1);
      } finally {
        if (!cancelled) {
          setLoading(false);
          setLoaded(true);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [filters, categories, fixedCategory, basePath, router]);

  const mergedCategories = useMemo(() => {
    const list = categories ?? [];
    if (fixedCategory && !list.some((item) => item._id === fixedCategory._id)) {
      return [...list, fixedCategory];
    }
    return list;
  }, [categories, fixedCategory]);

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of mergedCategories) {
      map.set(String(category._id), category.name);
    }
    return map;
  }, [mergedCategories]);

  const update = (key: keyof Filters, value: string) => {
    setFilters((current) => ({
      ...current,
      [key]: value,
      ...(key === "page" ? {} : { page: "1" }),
    }));
  };

  const clearAll = () => {
    setFilters({ ...emptyFilters });
  };

  const changePage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    update("page", String(page));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const requestedPage = Number(filters.page || "1");
  const currentPage = Math.min(
    Math.max(1, Number.isFinite(requestedPage) ? requestedPage : 1),
    totalPages,
  );
  const pageItems = getPageItems(currentPage, totalPages);
  const firstItem = (currentPage - 1) * PAGE_SIZE + 1;
  const lastItem = Math.min(currentPage * PAGE_SIZE, total);

  const title = fixedCategory ? fixedCategory.name : "Browse listings";

  return (
    <main className="container-main py-12">
      <div className="section-kicker">DISCOVER SOMETHING GOOD</div>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">{title}</h1>
      <p className="mt-2 text-muted-foreground">
        Find your next favorite, already loved and ready for more.
      </p>

      <div className="mt-8 flex flex-col gap-6 lg:flex-row">
        <aside className="h-fit w-full shrink-0 rounded-xl border border-border bg-white p-5 lg:w-60">
          <div className="mb-5 flex justify-between">
            <strong>Filters</strong>
            <Link
              href={basePath}
              onClick={clearAll}
              className="text-xs font-bold text-primary"
            >
              Clear all
            </Link>
          </div>

          <div className="flex flex-col gap-4">
            <label>
              <span className="label">Search</span>
              <input
                className="field"
                placeholder="What are you looking for?"
                value={filters.q}
                onChange={(event) => update("q", event.target.value)}
              />
            </label>

            <label>
              <span className="label">Category</span>
              <select
                className="field"
                value={fixedCategory ? fixedCategory.slug ?? fixedCategory._id : filters.category}
                onChange={(event) => {
                  if (fixedCategory) {
                    const value = event.target.value;
                    if (value === (fixedCategory.slug ?? fixedCategory._id)) return;
                    router.push(`/browse${value ? `?category=${encodeURIComponent(value)}` : ""}`);
                    return;
                  }
                  update("category", event.target.value);
                }}
              >
                <option value="">All categories</option>
                {mergedCategories.map((category) => (
                  <option
                    key={category._id}
                    value={category.slug ?? category._id}
                  >
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="label">Condition</span>
              <select
                className="field"
                value={filters.condition}
                onChange={(event) => update("condition", event.target.value)}
              >
                <option value="">Any condition</option>
                {conditions.map((condition) => (
                  <option key={condition.value} value={condition.value}>
                    {condition.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="label">Location</span>
              <select
                className="field"
                value={filters.location}
                onChange={(event) => update("location", event.target.value)}
              >
                <option value="">All locations</option>
                {locations.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <span className="label">Price range (৳)</span>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  aria-label="Minimum price"
                  className="field min-w-0"
                  placeholder="Min"
                  value={filters.min}
                  onChange={(event) => update("min", event.target.value)}
                />
                <input
                  type="number"
                  min="0"
                  aria-label="Maximum price"
                  className="field min-w-0"
                  placeholder="Max"
                  value={filters.max}
                  onChange={(event) => update("max", event.target.value)}
                />
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-5 flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              {loading || !loaded ? (
                <>
                  <span className="font-bold text-primary">
                    Finding listings
                  </span>
                  <LoadingDots />
                </>
              ) : (
                `${total} listings found`
              )}
            </p>
            <select
              aria-label="Sort listings"
              className="field max-w-48"
              value={filters.sort}
              onChange={(event) => update("sort", event.target.value)}
            >
              <option value="">Newest first</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
              <option value="popular">Most popular</option>
            </select>
          </div>

          {loading || !loaded || categories === null ? (
            <ListingGridSkeleton count={PAGE_SIZE} />
          ) : listings.length ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {listings.map((listing) => (
                <ListingCard
                  key={listing._id}
                  listing={listing}
                  categoryName={
                    listing.categoryId
                      ? categoryNameById.get(String(listing.categoryId))
                      : undefined
                  }
                />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-white p-12 text-center">
              <Search className="mx-auto text-primary" />
              <h2 className="mt-4 font-extrabold">
                {error ? "Something went wrong" : "No listings found"}
              </h2>
              <p className="mt-2 text-muted-foreground">
                {error || "Try a different search or clear your filters."}
              </p>
            </div>
          )}

          {loaded && !loading && total > 0 ? (
            <nav
              aria-label="Listings pagination"
              className="mt-8 flex flex-col items-center gap-3"
            >
              <p className="text-xs text-muted-foreground">
                Showing {firstItem}–{lastItem} of {total} listings
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => changePage(currentPage - 1)}
                  disabled={currentPage <= 1}
                  aria-label="Previous page"
                  className="flex h-10 items-center gap-1 rounded-lg border border-border bg-white px-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} /> Prev
                </button>

                {pageItems.map((item) =>
                  typeof item === "number" ? (
                    <button
                      key={item}
                      type="button"
                      onClick={() => changePage(item)}
                      aria-current={currentPage === item ? "page" : undefined}
                      className={`size-10 rounded-lg border border-border font-bold ${
                        currentPage === item
                          ? "bg-primary text-white"
                          : "bg-white"
                      }`}
                    >
                      {item}
                    </button>
                  ) : (
                    <span
                      key={item}
                      aria-hidden="true"
                      className="px-1 text-sm font-bold text-muted-foreground"
                    >
                      …
                    </span>
                  ),
                )}

                <button
                  type="button"
                  onClick={() => changePage(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  aria-label="Next page"
                  className="flex h-10 items-center gap-1 rounded-lg border border-border bg-white px-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            </nav>
          ) : null}
        </div>
      </div>
    </main>
  );
}
