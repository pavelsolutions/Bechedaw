import { notFound } from "next/navigation";
import { ListingDetail } from "@/components/marketplace/listing-detail";
import { API_BASE_URL } from "@/lib/api";
import type { Category, Listing, Review } from "@/lib/types";


// Listing Page Details
export default async function ListingDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const response = await fetch(
    `${API_BASE_URL}/listings/${encodeURIComponent(id)}`,
    { cache: "no-store" },
  );

  if (!response.ok) notFound();
  const result = await response.json();
  const listing = result?.data as Listing | undefined;
  if (!listing) notFound();

  let categoryName: string | undefined;
  if (listing.categoryId) {
    try {
      const categoryResponse = await fetch(
        `${API_BASE_URL}/categories/${encodeURIComponent(String(listing.categoryId))}`,
        { cache: "no-store" },
      );
      if (categoryResponse.ok) {
        const categoryResult = await categoryResponse.json();
        categoryName = (categoryResult?.data as Category | undefined)?.name;
      }
    } catch {
      categoryName = undefined;
    }
  }

  let reviews: Review[] = [];
  try {
    const reviewsResponse = await fetch(
      `${API_BASE_URL}/reviews/listing/${encodeURIComponent(id)}`,
      { cache: "no-store" },
    );
    if (reviewsResponse.ok) {
      const reviewsResult = await reviewsResponse.json();
      if (Array.isArray(reviewsResult?.data)) {
        reviews = reviewsResult.data as Review[];
      }
    }
  } catch {
    reviews = [];
  }

  return (
    <ListingDetail
      listing={listing}
      categoryName={categoryName}
      reviews={reviews}
    />
  );
}


// listing pagination