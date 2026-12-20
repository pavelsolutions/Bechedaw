"use client";

import { Suspense } from "react";
import { BrowseSkeleton } from "@/components/marketplace/loading";
import { BrowseView } from "@/components/marketplace/browse-view";

export default function BrowsePage() {
  return (
    <Suspense fallback={<BrowseSkeleton />}>
      <BrowseView basePath="/browse" />
    </Suspense>
  );
}
