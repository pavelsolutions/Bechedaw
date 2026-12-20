import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BrowseView } from "@/components/marketplace/browse-view";
import { BrowseSkeleton } from "@/components/marketplace/loading";
import { API_BASE_URL } from "@/lib/api";
import type { Category } from "@/lib/types";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const response = await fetch(
    `${API_BASE_URL}/categories/${encodeURIComponent(id)}`,
    { cache: "no-store" },
  );

  if (!response.ok) notFound();
  const result = await response.json();
  const category = result?.data as Category | undefined;
  if (!category) notFound();

  return (
    <Suspense fallback={<BrowseSkeleton title={category.name} />}>
      <BrowseView basePath={`/categories/${encodeURIComponent(id)}`} fixedCategory={category} />
    </Suspense>
  );
}
