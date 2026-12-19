"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Heart, ShoppingBag, Wallet } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { apiJson } from "@/lib/api-client";
import { API_BASE_URL } from "@/lib/api";
import { formatDate, formatTaka } from "@/lib/format";
import type { Category, Listing, Order, Review } from "@/lib/types";
import {
  DashboardLoading,
  DashboardShell,
  EmptyState,
  SectionCard,
  SignInPrompt,
  StatCard,
  UnauthorizedPanel,
  type DashboardTab,
} from "@/components/marketplace/dashboard-ui";
import { ListingCard } from "@/components/marketplace/listing-card";
import { OrdersPanel } from "@/components/marketplace/orders-panel";
import { ProfileForm } from "@/components/marketplace/profile-form";
import { SellerApplicationPanel } from "@/components/marketplace/seller-application-panel";
import { toast } from "@/components/ui/toast";

const TABS = [
  ["overview", "Overview"],
  ["orders", "My orders"],
  ["wishlist", "Wishlist"],
  ["reviews", "My reviews"],
  ["profile", "Profile"],
  ["seller", "Become a seller"],
] as const satisfies readonly DashboardTab[];

type SessionUser = {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  sellerStatus?: string | null;
};

function UserDashboardContent() {
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab") || "overview";
  const paymentResult = searchParams.get("payment");
  const needsPaymentReconciliation =
    paymentResult === "success" && !searchParams.get("session_id");
  const paymentMessage =
    paymentResult === "success"
      ? "Payment returned from Stripe. Your order status is being refreshed."
      : paymentResult === "cancelled"
        ? "Payment wasn't completed. You can try again from My orders."
        : "";
  const activeTab = TABS.some(([id]) => id === requestedTab)
    ? requestedTab
    : "overview";
  const heading = TABS.find(([id]) => id === activeTab)?.[1] || "Overview";

  const { data: session, isPending, refetch } = useSession();
  const user = session?.user as SessionUser | undefined;
  const userId = user?.id;
  const role = user?.role;

  const [orders, setOrders] = useState<Order[] | null>(null);
  const [wishlist, setWishlist] = useState<Listing[] | null>(null);
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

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
    if (!paymentMessage) return;
    toast.add({
      id: `payment-return-${paymentResult}`,
      title:
        paymentResult === "success" ? "Payment received" : "Payment cancelled",
      description: paymentMessage,
      type: paymentResult === "success" ? "success" : "warning",
    });
  }, [paymentMessage, paymentResult]);

  const load = useCallback(async () => {
    if (needsPaymentReconciliation) {
      const reconciliation = await apiJson("/payments/reconcile", {
        method: "POST",
      });
      if (!reconciliation.ok) {
        const message =
          reconciliation.error ||
          "The payment status could not be refreshed from Stripe.";
        setError(message);
        toast.add({
          title: "Could not refresh payment status",
          description: message,
          type: "error",
        });
      }
    }
    const [ordersResult, wishlistResult, reviewsResult] = await Promise.all([
      apiJson<Order[]>("/orders/mine"),
      apiJson<Listing[]>("/wishlist"),
      apiJson<Review[]>("/reviews/mine"),
    ]);

    if (ordersResult.ok && Array.isArray(ordersResult.data)) {
      setOrders(ordersResult.data);
    } else {
      setOrders([]);
      setError((current) => current || ordersResult.error || "Could not load your orders.");
    }
    if (wishlistResult.ok && Array.isArray(wishlistResult.data)) {
      setWishlist(wishlistResult.data);
    } else {
      setWishlist([]);
      setError((current) => current || wishlistResult.error || "Could not load your wishlist.");
    }
    if (reviewsResult.ok && Array.isArray(reviewsResult.data)) {
      setReviews(reviewsResult.data);
    } else {
      setReviews([]);
      setError((current) => current || reviewsResult.error || "Could not load your reviews.");
    }
    setLoaded(true);
  }, [needsPaymentReconciliation]);

  useEffect(() => {
    if (!userId || role === "admin") return;
    void load();
  }, [userId, role, load]);

  const refreshOrders = useCallback(async () => {
    const result = await apiJson<Order[]>("/orders/mine");
    if (result.ok && Array.isArray(result.data)) {
      setOrders(result.data);
    } else {
      const message = result.error || "Could not refresh your orders.";
      setError(message);
      toast.add({
        title: "Orders not refreshed",
        description: message,
        type: "error",
      });
    }
  }, []);

  const refreshReviews = useCallback(async () => {
    const result = await apiJson<Review[]>("/reviews/mine");
    if (result.ok && Array.isArray(result.data)) {
      setReviews(result.data);
    } else {
      const message = result.error || "Could not refresh your reviews.";
      setError(message);
      toast.add({
        title: "Reviews not refreshed",
        description: message,
        type: "error",
      });
    }
  }, []);

  const categoryNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categories) {
      map.set(String(category._id), category.name);
    }
    return map;
  }, [categories]);

  if (isPending) return <DashboardLoading />;
  if (!session || !user) return <SignInPrompt />;
  if (role === "admin") return <UnauthorizedPanel />;
  if (!loaded) return <DashboardLoading />;

  const ordersList = orders ?? [];
  const wishlistList = wishlist ?? [];
  const reviewsList = reviews ?? [];
  const spent = ordersList
    .filter((order) => order.paymentStatus === "paid")
    .reduce(
      (total, order) =>
        total + (typeof order.amount === "number" ? order.amount : 0),
      0,
    );

  return (
    <DashboardShell
      name={user.name}
      role="user"
      tabs={TABS}
      activeTab={activeTab}
      heading={heading}
    >
      {activeTab === "orders" && paymentMessage ? (
        <p
          role="status"
          className="mb-4 rounded-lg bg-secondary px-3 py-2 text-sm text-primary"
        >
          {paymentMessage}
        </p>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              setLoaded(false);
              setError("");
              void load();
            }}
            className="font-bold underline"
          >
            Try again
          </button>
        </div>
      ) : null}

      {activeTab === "overview" ? (
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="My orders" value={ordersList.length} icon={ShoppingBag} />
            <StatCard label="Wishlist" value={wishlistList.length} icon={Heart} />
            <StatCard label="Total spent" value={formatTaka(spent)} icon={Wallet} />
          </div>
          <OrdersPanel
            title="Recent orders"
            orders={ordersList.slice(0, 4)}
            reviews={reviewsList}
            onRefreshOrders={refreshOrders}
            onRefreshReviews={refreshReviews}
          />
        </div>
      ) : null}

      {activeTab === "orders" ? (
        <OrdersPanel
          title="My orders"
          orders={ordersList}
          reviews={reviewsList}
          allowReview
          allowDeliver
          onRefreshOrders={refreshOrders}
          onRefreshReviews={refreshReviews}
        />
      ) : null}

      {activeTab === "wishlist" ? (
        wishlistList.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {wishlistList.map((listing) => (
              <ListingCard
                key={listing._id}
                listing={listing}
                categoryName={
                  listing.categoryId
                    ? categoryNames.get(String(listing.categoryId))
                    : undefined
                }
                onWishlistChange={(saved) => {
                  if (saved) return;
                  setWishlist((current) =>
                    current
                      ? current.filter((item) => item._id !== listing._id)
                      : current,
                  );
                }}
              />
            ))}
          </div>
        ) : (
          <EmptyState text="Your wishlist is empty. Browse listings to find something you love." />
        )
      ) : null}

      {activeTab === "reviews" ? (
        <SectionCard title="Reviews">
          {reviewsList.length ? (
            <div className="flex flex-col">
              {reviewsList.map((review, index) => (
                <div
                  key={review._id || `${review.orderId || "review"}-${index}`}
                  className="border-b border-border py-4 first:pt-0 last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong>{review.rating} / 5 stars</strong>
                    {review.createdAt ? (
                      <span className="text-xs text-muted-foreground">
                        {formatDate(review.createdAt)}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-muted-foreground">
                    {review.comment || "No comment."}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState text="No reviews yet." />
          )}
        </SectionCard>
      ) : null}

      {activeTab === "profile" ? (
        <SectionCard title="Your profile">
          <ProfileForm
            onSaved={() => {
              void refetch();
            }}
          />
        </SectionCard>
      ) : null}

      {activeTab === "seller" ? (
        <SectionCard title="Become a seller">
          <p className="mb-5 text-sm leading-6 text-muted-foreground">
            Turn the things you no longer use into someone else&apos;s next
            favorite. Apply to join our community of sellers and start listing
            once you&apos;re approved.
          </p>
          <SellerApplicationPanel
            approvedSeller={
              role === "seller" && user.sellerStatus === "approved"
            }
          />
        </SectionCard>
      ) : null}
    </DashboardShell>
  );
}

export default function UserDashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <UserDashboardContent />
    </Suspense>
  );
}
