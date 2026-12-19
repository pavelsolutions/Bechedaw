"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import type { Category, Listing } from "@/lib/types";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [counts, setCounts] = useState<Map<string, number>>(new Map());
  const [images, setImages] = useState<Map<string, string>>(new Map());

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
      const nextImages = new Map<string, string>();
      const listingItems: Listing[] = Array.isArray(listingResult?.data)
        ? listingResult.data
        : [];
      const nextCounts = new Map<string, number>();
      for (const listing of listingItems) {
        if (!listing.categoryId) continue;
        const key = String(listing.categoryId);
        nextCounts.set(key, (nextCounts.get(key) ?? 0) + 1);
        const image = listing.images?.find((value) => Boolean(value));
        if (image && !nextImages.has(key)) {
          nextImages.set(key, image);
        }
      }
      setCounts(nextCounts);
      setImages(nextImages);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="container-main py-12">
      <div className="section-kicker">SOMETHING FOR EVERYONE</div>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">
        Explore by category
      </h1>
      <p className="mt-2 text-muted-foreground">
        Your next great find is just around the corner.
      </p>

      {categories === null ? (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
            <div key={item} className="h-36 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : categories.length ? (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map((category) => (
            <Link
              key={category._id}
              href={`/categories/${category.slug ?? category._id}`}
              className="group flex flex-col items-center gap-3 rounded-xl border border-border bg-white px-3 py-5 text-center transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex size-16 items-center justify-center overflow-hidden rounded-full bg-muted">
                {(() => {
                  const categoryImage =
                    category.image || images.get(String(category._id));
                  return categoryImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={categoryImage}
                      alt={category.name}
                      className="size-full object-cover"
                    />
                  ) : (
                    <span className="text-lg font-extrabold text-primary">
                      {category.name.charAt(0)}
                    </span>
                  );
                })()}
              </div>
              <div>
                <h3 className="text-xs font-extrabold">{category.name}</h3>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {counts.get(String(category._id)) ?? 0} listings
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-8 rounded-xl border border-border bg-white p-8 text-center text-sm text-muted-foreground">
          No categories are available yet. Check back soon.
        </p>
      )}
    </main>
  );
}
