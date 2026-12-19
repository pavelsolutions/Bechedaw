"use client";

import { Suspense } from "react";
import { BrowseView } from "@/components/marketplace/browse-view";

function BrowseFallback() {
  return (
    <main className="container-main py-12">
      <div className="section-kicker">DISCOVER SOMETHING GOOD</div>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">
        Browse listings
      </h1>
      <p className="mt-2 text-muted-foreground">
        Find your next favorite, already loved and ready for more.
      </p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <div key={item} className="h-80 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    </main>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<BrowseFallback />}>
      <BrowseView basePath="/browse" />
    </Suspense>
  );
}
