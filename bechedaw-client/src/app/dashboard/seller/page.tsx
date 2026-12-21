"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Eye, Package, ShoppingBag, Wallet } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { apiJson, type ApiResult } from "@/lib/api-client";
import { API_BASE_URL } from "@/lib/api";
import { formatDate, formatTaka } from "@/lib/format";
import type {
  Category,
  Listing,
  Order,
  Review,
  SellerAnalytics,
} from "@/lib/types";
import {
  DashboardLoading,
  DashboardShell,
  EmptyState,
  SectionCard,
  SignInPrompt,
  StatCard,
  StatusPill,
  UnauthorizedPanel,
  type DashboardTab,
} from "@/components/marketplace/dashboard-ui";
import { ConfirmDialog } from "@/components/marketplace/confirm-dialog";
import {
  ListingStatusCard,
  OrderTrendCard,
  PopularCategoriesCard,
  RevenueTrendCard,
} from "@/components/marketplace/analytics-charts";
import { ListingForm } from "@/components/marketplace/listing-form";
import { OrdersPanel } from "@/components/marketplace/orders-panel";
import { ProfileForm } from "@/components/marketplace/profile-form";
import { toast } from "@/components/ui/toast";

const TABS = [
  ["overview", "Overview"],
  ["listings", "My listings"],
  ["new", "Create listing"],
  ["orders", "My sales"],
  ["purchases", "My purchases"],
  ["earnings", "Earnings"],
  ["reviews", "Reviews"],
  ["profile", "Profile"],
] as const satisfies readonly DashboardTab[];

type SessionUser = {
  id?: string;
  name?: string;
  role?: string;
  sellerStatus?: string | null;
};

function SellerDashboardContent() {
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab") || "overview";
  const activeTab =
    requestedTab === "edit" || TABS.some(([id]) => id === requestedTab)
      ? requestedTab
      : "overview";
  const heading = TABS.find(([id]) => id === activeTab)?.[1] || "Overview";
  const editId = searchParams.get("id");

  const { data: session, isPending, refetch } = useSession();
  const user = session?.user as SessionUser | undefined;
  const userId = user?.id;
  const role = user?.role;
  const approved = role === "seller" && user?.sellerStatus === "approved";

  const [listings, setListings] = useState<Listing[]>([]);
  const [sales, setSales] = useState<Order[]>([]);
  const [purchases, setPurchases] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [analytics, setAnalytics] = useState<SellerAnalytics | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesReady, setCategoriesReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Listing | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/categories`)
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null)
      .then((result) => {
        if (cancelled) return;
        setCategories(Array.isArray(result?.data) ? result.data : []);
        setCategoriesReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshAnalytics = useCallback(async () => {
    const result = await apiJson<SellerAnalytics>("/analytics/seller");
    if (result.ok && result.data) {
      setAnalytics(result.data);
    }
  }, []);

  const load = useCallback(async () => {
    setLoaded(false);
    setError("");

    const [
      listingsResult,
      salesResult,
      purchasesResult,
      reviewsResult,
      analyticsResult,
    ] = await Promise.all([
      approved
        ? apiJson<Listing[]>("/listings/seller/mine")
        : Promise.resolve<ApiResult<Listing[]>>({
            ok: true,
            status: 200,
            data: [],
          }),
      apiJson<Order[]>("/orders/sales"),
      apiJson<Order[]>("/orders/mine"),
      apiJson<Review[]>("/reviews/mine"),
      apiJson<SellerAnalytics>("/analytics/seller"),
    ]);

    let firstError = "";

    if (listingsResult.ok && Array.isArray(listingsResult.data)) {
      setListings(listingsResult.data);
    } else {
      setListings([]);
      if (!firstError) firstError = listingsResult.error || "Could not load your listings.";
    }

    if (salesResult.ok && Array.isArray(salesResult.data)) {
      setSales(salesResult.data);
    } else {
      setSales([]);
      if (!firstError) firstError = salesResult.error || "Could not load your sales.";
    }

    if (purchasesResult.ok && Array.isArray(purchasesResult.data)) {
      setPurchases(purchasesResult.data);
    } else {
      setPurchases([]);
      if (!firstError) firstError = purchasesResult.error || "Could not load your purchases.";
    }

    if (reviewsResult.ok && Array.isArray(reviewsResult.data)) {
      setReviews(reviewsResult.data);
    } else {
      setReviews([]);
      if (!firstError) firstError = reviewsResult.error || "Could not load your reviews.";
    }

    if (analyticsResult.ok && analyticsResult.data) {
      setAnalytics(analyticsResult.data);
    } else {
      setAnalytics(null);
      if (!firstError) {
        firstError =
          analyticsResult.error ||
          "Could not load your seller dashboard statistics.";
      }
    }

    setError(firstError);
    setLoaded(true);
  }, [approved]);

  useEffect(() => {
    if (!userId || role !== "seller") return;
    void load();
  }, [userId, role, load]);

  useEffect(() => {
    setError("");
    setNotice("");
  }, [activeTab, editId]);

  const refreshListings = useCallback(async () => {
    if (!approved) return;
    const result = await apiJson<Listing[]>("/listings/seller/mine");
    if (result.ok && Array.isArray(result.data)) {
      setListings(result.data);
      void refreshAnalytics();
    } else if (!result.ok) {
      setError(result.error || "Could not refresh your listings.");
    }
  }, [approved, refreshAnalytics]);

  const refreshSales = useCallback(async () => {
    const result = await apiJson<Order[]>("/orders/sales");
    if (result.ok && Array.isArray(result.data)) {
      setSales(result.data);
      void refreshAnalytics();
    } else {
      setError(result.error || "Could not refresh your sales.");
    }
  }, [refreshAnalytics]);

  const refreshPurchases = useCallback(async () => {
    const result = await apiJson<Order[]>("/orders/mine");
    if (result.ok && Array.isArray(result.data)) {
      setPurchases(result.data);
      void refreshAnalytics();
    } else {
      setError(result.error || "Could not refresh your purchases.");
    }
  }, [refreshAnalytics]);

  const refreshReviews = useCallback(async () => {
    const result = await apiJson<Review[]>("/reviews/mine");
    if (result.ok && Array.isArray(result.data)) {
      setReviews(result.data);
      void refreshAnalytics();
    } else {
      setError(result.error || "Could not refresh your reviews.");
    }
  }, [refreshAnalytics]);

  const deleteListing = async (listing: Listing) => {
    setError("");
    setNotice("");
    setDeletingId(listing._id);
    const result = await apiJson(`/listings/${listing._id}`, {
      method: "DELETE",
    });
    setDeletingId(null);
    if (!result.ok) {
      const message = result.error || "Listing could not be removed.";
      setError(message);
      toast.add({
        title: "Listing not removed",
        description: message,
        type: "error",
      });
      return;
    }
    setListings((current) =>
      current.filter((item) => item._id !== listing._id),
    );
    void refreshAnalytics();
    setNotice("Listing removed.");
    toast.add({
      title: "Listing removed",
      description: `"${listing.title}" was removed from your listings.`,
      type: "success",
    });
  };

  const confirmDeleteListing = async () => {
    if (!pendingDelete) return;
    const listing = pendingDelete;
    await deleteListing(listing);
    setPendingDelete(null);
  };

  const paidSales = useMemo(
    () => sales.filter((order) => order.paymentStatus === "paid"),
    [sales],
  );
  const editingListing = useMemo(
    () => (editId ? listings.find((item) => item._id === editId) : undefined),
    [listings, editId],
  );

  if (isPending) return <DashboardLoading />;
  if (!session || !user) return <SignInPrompt />;
  if (role !== "seller") return <UnauthorizedPanel />;
  if (!loaded) return <DashboardLoading />;

  return (
    <DashboardShell
      name={user.name}
      role="seller"
      tabs={TABS}
      activeTab={activeTab}
      heading={heading}
      headingAction={
        approved ? (
          <Link href="/dashboard/seller?tab=new" className="btn-primary text-xs">
            + Add listing
          </Link>
        ) : undefined
      }
    >
      {error ? (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load()}
            className="font-bold underline"
          >
            Try again
          </button>
        </div>
      ) : null}
      {notice ? (
        <p
          role="status"
          className="mb-4 rounded-lg bg-secondary px-3 py-2 text-sm text-primary"
        >
          {notice}
        </p>
      ) : null}

      {!approved ? (
        <div className="mb-5 rounded-xl bg-secondary p-5">
          <strong>
            Seller application: {user.sellerStatus || "not started"}
          </strong>
          <p className="mt-1 text-sm text-muted-foreground">
            Your account must be approved before you can create listings.
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-5">
        {activeTab === "overview" ? (
          analytics ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="My listings"
                  value={analytics.summary.totalListings}
                  icon={Package}
                />
                <StatCard
                  label="Orders received"
                  value={analytics.summary.totalOrders}
                  icon={ShoppingBag}
                />
                <StatCard
                  label="Revenue"
                  value={formatTaka(analytics.summary.totalRevenue)}
                  icon={Wallet}
                />
                <StatCard
                  label="Active listings"
                  value={analytics.summary.activeListings}
                  icon={Eye}
                />
              </div>
              <div className="grid gap-5 xl:grid-cols-2">
                <RevenueTrendCard data={analytics.monthlyRevenue} />
                <OrderTrendCard data={analytics.monthlyOrders} />
                <ListingStatusCard
                  data={analytics.listingStatusDistribution}
                  title="Listing status distribution"
                />
                <PopularCategoriesCard data={analytics.popularCategories} />
              </div>
              <SectionCard title="Recent orders">
                <OrdersPanel
                  title="Recent orders"
                  bare
                  readOnly
                  orders={sales.slice(0, 4)}
                  detailsBasePath="/dashboard/seller/orders"
                  onRefreshOrders={refreshSales}
                />
              </SectionCard>
            </>
          ) : (
            <EmptyState text="Seller dashboard statistics could not be loaded right now." />
          )
        ) : null}

        {activeTab === "listings" ? (
          <SectionCard title="My listings">
            {!approved ? (
              <p className="text-sm text-muted-foreground">
                Once your seller application is approved, your listings will
                appear here.
              </p>
            ) : listings.length ? (
              <div className="flex flex-col">
                {listings.map((listing) => (
                  <div
                    key={listing._id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4 first:pt-0 last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <strong className="block break-words">{listing.title}</strong>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatTaka(listing.price)} · {listing.views ?? 0} views
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusPill value={listing.status} />
                      <Link
                        href={`/dashboard/seller?tab=edit&id=${listing._id}`}
                        className="font-bold text-primary"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        disabled={deletingId === listing._id}
                        onClick={() => setPendingDelete(listing)}
                        className="font-bold text-destructive disabled:opacity-60"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState text="You haven’t added a listing yet." />
            )}
          </SectionCard>
        ) : null}

        {activeTab === "new" ? (
          !approved ? (
            <SectionCard title="Create a listing">
              <p className="text-sm text-muted-foreground">
                Your account must be approved before you can create listings.
              </p>
              <Link
                href="/dashboard/user?tab=seller"
                className="btn-outline mt-4 text-xs"
              >
                View seller application
              </Link>
            </SectionCard>
          ) : !categoriesReady ? (
            <div className="skeleton h-72 rounded-xl" />
          ) : (
            <ListingForm categories={categories} onSaved={refreshListings} />
          )
        ) : null}

        {activeTab === "edit" ? (
          !approved ? (
            <SectionCard title="Edit listing">
              <p className="text-sm text-muted-foreground">
                Your account must be approved before you can edit listings.
              </p>
              <Link
                href="/dashboard/user?tab=seller"
                className="btn-outline mt-4 text-xs"
              >
                View seller application
              </Link>
            </SectionCard>
          ) : !categoriesReady ? (
            <div className="skeleton h-72 rounded-xl" />
          ) : !editId ? (
            <SectionCard title="Edit listing">
              <EmptyState text="No listing selected." />
              <Link
                href="/dashboard/seller?tab=listings"
                className="btn-outline mt-4 text-xs"
              >
                Back to my listings
              </Link>
            </SectionCard>
          ) : editingListing ? (
            <ListingForm
              key={editingListing._id}
              categories={categories}
              listing={editingListing}
              onSaved={refreshListings}
            />
          ) : (
            <SectionCard title="Edit listing">
              <EmptyState text="We couldn’t find that listing in your account." />
              <Link
                href="/dashboard/seller?tab=listings"
                className="btn-outline mt-4 text-xs"
              >
                Back to my listings
              </Link>
            </SectionCard>
          )
        ) : null}

        {activeTab === "orders" ? (
          <OrdersPanel
            title="Orders received"
            orders={sales}
            allowCancel={false}
            allowPay={false}
            allowShip
            detailsBasePath="/dashboard/seller/orders"
            onRefreshOrders={refreshSales}
          />
        ) : null}

        {activeTab === "purchases" ? (
          <OrdersPanel
            title="My purchases"
            orders={purchases}
            reviews={reviews}
            allowReview
            allowDeliver
            detailsBasePath="/dashboard/seller/orders"
            onRefreshOrders={refreshPurchases}
            onRefreshReviews={refreshReviews}
          />
        ) : null}

        {activeTab === "earnings" ? (
          <SectionCard title="Earnings overview">
            <p className="text-sm text-muted-foreground">Paid orders revenue</p>
            <p className="mt-2 text-3xl font-extrabold text-primary">
              {formatTaka(analytics?.summary.totalRevenue ?? 0)}
            </p>
            {analytics ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {analytics.summary.paidOrders} paid orders · Average order{" "}
                {formatTaka(analytics.summary.averageOrderValue)}
              </p>
            ) : null}
            <div className="mt-6">
              <OrdersPanel
                title="Earnings overview"
                bare
                readOnly
                orders={paidSales}
                detailsBasePath="/dashboard/seller/orders"
                onRefreshOrders={refreshSales}
                emptyText="No paid orders yet."
              />
            </div>
          </SectionCard>
        ) : null}

        {activeTab === "reviews" ? (
          <SectionCard title="Reviews">
            <p className="mb-4 text-sm leading-6 text-muted-foreground">
              Reviews you’ve written for your purchases. Received seller
              reviews aren’t available from the current API yet.
            </p>
            {reviews.length ? (
              <div className="flex flex-col">
                {reviews.map((review, index) => (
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
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open && deletingId === null) setPendingDelete(null);
        }}
        title="Remove listing?"
        description={
          pendingDelete
            ? `Remove "${pendingDelete.title}"? It will no longer be visible in the marketplace.`
            : ""
        }
        confirmLabel="Remove"
        destructive
        loading={
          deletingId !== null && deletingId === pendingDelete?._id
        }
        onConfirm={confirmDeleteListing}
      />
    </DashboardShell>
  );
}

export default function SellerDashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <SellerDashboardContent />
    </Suspense>
  );
}
