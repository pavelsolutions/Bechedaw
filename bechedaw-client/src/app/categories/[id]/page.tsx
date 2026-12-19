import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BrowseView } from "@/components/marketplace/browse-view";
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
    <Suspense
      fallback={
        <main className="container-main py-12">
          <div className="section-kicker">DISCOVER SOMETHING GOOD</div>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">
            {category.name}
          </h1>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                className="h-80 animate-pulse rounded-xl bg-muted"
              />
            ))}
          </div>
        </main>
      }
    >
      <BrowseView basePath={`/categories/${encodeURIComponent(id)}`} fixedCategory={category} />
    </Suspense>
  );
}
