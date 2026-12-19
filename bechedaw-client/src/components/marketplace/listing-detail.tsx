"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Heart, MapPin, Star } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import {
  formatCondition,
  formatDate,
  formatTaka,
  initials,
} from "@/lib/format";
import type { Listing, Review } from "@/lib/types";
import { useWishlist } from "@/components/marketplace/wishlist-provider";
import { toast } from "@/components/ui/toast";

type ListingDetailProps = {
  listing: Listing;
  categoryName?: string;
  reviews?: Review[];
};

export function ListingDetail({
  listing,
  categoryName,
  reviews = [],
}: ListingDetailProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const { ids, pendingId, toggle } = useWishlist();

  const image = listing.images?.[0];
  const saved = ids.has(listing._id);
  const pending = pendingId === listing._id;
  const sellerName = listing.seller?.name || "Bechedaw seller";

  const handleWishlist = async () => {
    if (!session) {
      toast.add({
        title: "Log in to save listings",
        description: "Sign in to add items to your wishlist.",
        type: "info",
      });
      router.push("/login");
      return;
    }
    const result = await toggle(listing._id);
    if (result.ok) {
      toast.add({
        title: saved ? "Removed from wishlist" : "Added to wishlist",
        description: saved
          ? `${listing.title} was removed from your wishlist.`
          : `${listing.title} was saved to your wishlist.`,
        type: "success",
      });
    } else {
      toast.add({
        title: "Wishlist not updated",
        description: result.error || "Could not update your wishlist.",
        type: "error",
      });
    }
  };

  return (
    <main className="container-main py-10">
      <Link
        href="/browse"
        className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground"
      >
        <ArrowLeft size={16} /> Back to listings
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl bg-muted">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt={listing.title}
              className="aspect-square w-full object-cover"
            />
          ) : (
            <div className="grid aspect-square w-full place-items-center text-sm text-muted-foreground">
              No image
            </div>
          )}
        </div>

        <div>
          <span className="section-kicker">
            {categoryName || "Listing"} · {formatCondition(listing.condition)}
          </span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight">
            {listing.title}
          </h1>
          <p className="mt-4 text-3xl font-extrabold text-primary">
            {formatTaka(listing.price)}
          </p>
          <p className="mt-3 flex items-center gap-2 text-muted-foreground">
            <MapPin size={16} /> {listing.location} <span>·</span>{" "}
            {listing.views ?? 0} views
          </p>

          <div className="my-7 border-y border-border py-6">
            <h2 className="font-extrabold">About this item</h2>
            <p className="mt-3 whitespace-pre-line leading-7 text-muted-foreground">
              {listing.description}
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-secondary p-4">
            <div className="flex size-12 items-center justify-center rounded-full bg-primary font-extrabold text-white">
              {initials(sellerName)}
            </div>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">Listed by</p>
              <strong>{sellerName}</strong>
            </div>
            {typeof listing.rating === "number" ? (
              <span className="inline-flex items-center gap-1 text-[#b77b10]">
                <Star size={14} fill="currentColor" /> {listing.rating.toFixed(1)}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">
                Community seller
              </span>
            )}
            {typeof listing.reviewCount === "number" ? (
              <span className="text-xs text-muted-foreground">
                ({listing.reviewCount})
              </span>
            ) : null}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {listing.status === "sold" ? (
              <span className="btn-outline flex-1">Sold</span>
            ) : (
              <Link
                href={session ? `/checkout/${listing._id}` : "/login"}
                className="btn-primary flex-1"
              >
                Buy now <ArrowRight size={16} />
              </Link>
            )}
            <button
              type="button"
              disabled={pending}
              onClick={() => void handleWishlist()}
              className="btn-outline"
            >
              <Heart size={17} fill={saved ? "currentColor" : "none"} /> Wishlist
            </button>
          </div>
        </div>
      </div>

      <section className="mt-10 border-t border-border pt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="section-kicker">COMMUNITY FEEDBACK</div>
            <h2 className="mt-2 text-2xl font-extrabold">Reviews</h2>
          </div>
          {typeof listing.rating === "number" ? (
            <span className="inline-flex items-center gap-1 text-sm font-bold text-[#b77b10]">
              <Star size={16} fill="currentColor" />{" "}
              {listing.rating.toFixed(1)} ({listing.reviewCount ?? 0})
            </span>
          ) : null}
        </div>
        {reviews.length ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {reviews.map((review, index) => (
              <article
                key={review._id || `${review.createdAt || "review"}-${index}`}
                className="rounded-xl border border-border bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-[#cf941e]">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={14}
                        fill={
                          (review.rating ?? 0) >= star
                            ? "currentColor"
                            : "none"
                        }
                      />
                    ))}
                  </div>
                  {review.createdAt ? (
                    <span className="text-xs text-muted-foreground">
                      {formatDate(review.createdAt)}
                    </span>
                  ) : null}
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                  {review.comment || "No comment."}
                </p>
                <p className="mt-3 text-xs font-bold">
                  {review.reviewerName || "Verified buyer"}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-xl bg-secondary p-5 text-sm text-muted-foreground">
            No reviews yet. Buyers can leave a review after their order is
            marked as delivered.
          </p>
        )}
      </section>
    </main>
  );
}
