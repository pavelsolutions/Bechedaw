"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Heart, MapPin } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { formatCondition, formatTaka } from "@/lib/format";
import type { Listing } from "@/lib/types";
import { useWishlist } from "@/components/marketplace/wishlist-provider";
import { toast } from "@/components/ui/toast";

type ListingCardProps = {
  listing: Listing;
  categoryName?: string;
  onWishlistChange?: (saved: boolean) => void;
};

export function ListingCard({
  listing,
  categoryName,
  onWishlistChange,
}: ListingCardProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const { ids, pendingId, toggle } = useWishlist();

  const image = listing.images?.[0];
  const saved = ids.has(listing._id);
  const pending = pendingId === listing._id;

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
      onWishlistChange?.(!saved);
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
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-white card-shadow">
      <div className="relative aspect-[1.18] overflow-hidden bg-muted">
        <Link href={`/listings/${listing._id}`} className="block size-full">
          {image ? (
            // Native img keeps the marketplace compatible with any configured image host.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt={listing.title}
              className="size-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="grid size-full place-items-center text-xs text-muted-foreground">
              No image
            </div>
          )}
        </Link>
        <span className="absolute left-3 top-3 rounded-md bg-white/95 px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-primary">
          {formatCondition(listing.condition)}
        </span>
        <button
          type="button"
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          disabled={pending}
          onClick={() => void handleWishlist()}
          className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-white text-foreground shadow-sm"
        >
          <Heart size={17} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
            {categoryName || "Listing"}
          </span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin size={13} />
            {listing.location}
          </span>
        </div>
        <Link
          href={`/listings/${listing._id}`}
          className="mt-2 line-clamp-1 text-[15px] font-extrabold"
        >
          {listing.title}
        </Link>
        <p className="mt-1 line-clamp-2 flex-1 text-xs leading-5 text-muted-foreground">
          {listing.description}
        </p>
        <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
          <strong className="text-base text-primary">
            {formatTaka(listing.price)}
          </strong>
          <Link
            href={`/listings/${listing._id}`}
            className="flex items-center gap-1 text-xs font-extrabold"
          >
            View details <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
