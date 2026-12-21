"use client";

import Link from "next/link";
import { FormEvent, ReactNode, useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  MapPin,
  Package,
  Star,
  Store,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { apiJson, downloadOrderReceipt } from "@/lib/api-client";
import { formatCondition, formatDate, formatTaka } from "@/lib/format";
import type { OrderDetail } from "@/lib/types";
import {
  DashboardLoading,
  EmptyState,
  SectionCard,
  SignInPrompt,
  StatusPill,
  UnauthorizedPanel,
} from "@/components/marketplace/dashboard-ui";
import { toast } from "@/components/ui/toast";

type DashboardRole = "user" | "seller" | "admin";

type OrderDetailViewProps = {
  orderId: string;
  dashboardRole: DashboardRole;
};

type SessionUser = {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
};

const STATUS_COPY: Record<string, string> = {
  pending: "Order placed",
  confirmed: "Order confirmed",
  shipped: "Marked as shipped",
  delivered: "Delivered to buyer",
  cancelled: "Order cancelled",
  refunded: "Payment refunded",
};

function formatDateTime(value?: string | Date | null): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-3 first:pt-0 last:border-b-0 last:pb-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="min-w-0 break-all text-right text-sm font-bold">
        {children}
      </span>
    </div>
  );
}

export function OrderDetailView({
  orderId,
  dashboardRole,
}: OrderDetailViewProps) {
  const { data: session, isPending } = useSession();
  const user = session?.user as SessionUser | undefined;
  const role = user?.role;
  const userId = user?.id ? String(user.id) : "";

  const canView =
    dashboardRole === "admin"
      ? role === "admin"
      : dashboardRole === "seller"
        ? role === "seller"
        : role === "user" || role === "seller";

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const load = useCallback(async () => {
    if (!orderId) {
      setOrder(null);
      setError("Order was not found.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    const result = await apiJson<OrderDetail>(
      `/orders/${encodeURIComponent(orderId)}`,
    );
    if (result.ok && result.data) {
      setOrder(result.data);
    } else {
      setOrder(null);
      setError(result.error || "Order details could not be loaded.");
    }
    setLoading(false);
  }, [orderId]);

  useEffect(() => {
    if (!canView) return;
    void load();
  }, [canView, load]);

  const markDelivered = async () => {
    setActionError("");
    setActionMessage("");
    setActionBusy("deliver");
    const result = await apiJson(`/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "delivered" }),
    });
    setActionBusy(null);
    if (!result.ok) {
      const message =
        result.error || "The order could not be marked as delivered.";
      setActionError(message);
      toast.add({
        title: "Could not update order",
        description: message,
        type: "error",
      });
      return;
    }
    setActionMessage("Order marked as delivered. You can now leave a review.");
    toast.add({
      title: "Order marked as delivered",
      description: "You can now leave a review for this order.",
      type: "success",
    });
    await load();
  };

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError("");
    setActionMessage("");
    setSubmittingReview(true);
    const result = await apiJson("/reviews", {
      method: "POST",
      body: JSON.stringify({
        orderId,
        rating: Number(rating),
        comment: comment.trim(),
      }),
    });
    setSubmittingReview(false);
    if (!result.ok) {
      const message = result.error || "Review could not be submitted.";
      setActionError(message);
      toast.add({
        title: "Review not submitted",
        description: message,
        type: "error",
      });
      return;
    }
    setReviewOpen(false);
    setComment("");
    setRating("5");
    setActionMessage("Thanks for sharing your review!");
    toast.add({
      title: "Review submitted",
      description: "Thanks for sharing your review!",
      type: "success",
    });
    await load();
  };

  const downloadReceipt = async () => {
    setActionError("");
    setActionMessage("");
    setDownloading(true);
    const result = await downloadOrderReceipt(orderId);
    setDownloading(false);
    if (!result.ok) {
      const message =
        result.error || "The payment receipt could not be downloaded.";
      setActionError(message);
      toast.add({
        title: "Receipt not downloaded",
        description: message,
        type: "error",
      });
      return;
    }
    toast.add({
      title: "Receipt downloaded",
      description: "Your payment receipt has been saved.",
      type: "success",
    });
  };

  if (isPending) return <DashboardLoading />;
  if (!session || !user) return <SignInPrompt />;
  if (!canView) return <UnauthorizedPanel />;

  const isBuyer = Boolean(
    userId && order?.buyerId && String(order.buyerId) === userId,
  );
  const isSeller = Boolean(
    userId && order?.sellerId && String(order.sellerId) === userId,
  );

  const backHref =
    dashboardRole === "admin"
      ? "/dashboard/admin?tab=orders"
      : dashboardRole === "seller"
        ? isSeller && !isBuyer
          ? "/dashboard/seller?tab=orders"
          : "/dashboard/seller?tab=purchases"
        : "/dashboard/user?tab=orders";

  if (loading && !order) {
    return <DashboardLoading text="Loading order details..." />;
  }

  if (!order) {
    return (
      <main className="container-main max-w-3xl py-16">
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 text-sm font-bold text-primary"
        >
          <ArrowLeft size={16} /> Back to orders
        </Link>
        <div className="mt-8">
          <EmptyState text={error || "Order was not found."} />
          <button
            type="button"
            onClick={() => void load()}
            className="btn-outline mt-5 text-xs"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  const listing = order.listing;
  const listingTitle = listing?.title || order.listingTitle || "Listing";
  const listingImage = listing?.images?.[0] || order.listingImage || null;
  const listingPrice =
    typeof listing?.price === "number" ? listing.price : order.amount;
  const canDownloadReceipt =
    order.paymentStatus === "paid" || order.receiptAvailable === true;
  const canDeliver = isBuyer && order.status === "shipped";
  const canReview =
    isBuyer && order.status === "delivered" && !order.review;
  const timeline = order.statusHistory?.length
    ? order.statusHistory
    : [
        {
          status: order.status || "pending",
          changedAt: order.createdAt,
          changedByRole: "buyer",
          changedByName: order.recipientName || null,
        },
      ];

  const actorLabel = (entry: (typeof timeline)[number]) => {
    if (entry.changedByRole === "buyer") {
      return entry.changedByName
        ? `Buyer · ${entry.changedByName}`
        : "Buyer";
    }
    if (entry.changedByRole === "seller") {
      return entry.changedByName
        ? `Seller · ${entry.changedByName}`
        : "Seller";
    }
    if (entry.changedByRole === "admin") return "Admin";
    return "System";
  };

  const paymentMethod = order.payment?.method
    ? order.payment.method.charAt(0).toUpperCase() +
      order.payment.method.slice(1)
    : "—";

  return (
    <main className="container-main max-w-5xl py-10">
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 text-sm font-bold text-primary"
      >
        <ArrowLeft size={16} /> Back to orders
      </Link>

      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="section-kicker">ORDER DETAILS</div>
          <h1 className="mt-2 break-words text-3xl font-extrabold tracking-tight">
            {listingTitle}
          </h1>
          <p className="mt-2 break-all text-sm text-muted-foreground">
            Order ID: {order._id}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Placed on {formatDate(order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <StatusPill value={order.status} />
          {order.paymentStatus ? (
            <StatusPill value={order.paymentStatus} />
          ) : null}
          {canDownloadReceipt ? (
            <button
              type="button"
              disabled={downloading}
              onClick={() => void downloadReceipt()}
              className="btn-primary text-xs disabled:opacity-60"
            >
              <Download size={15} />
              {downloading ? "Preparing..." : "Download receipt"}
            </button>
          ) : null}
        </div>
      </div>

      {actionError ? (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {actionError}
        </p>
      ) : null}
      {actionMessage ? (
        <p
          role="status"
          className="mt-4 rounded-lg bg-secondary px-3 py-2 text-sm text-primary"
        >
          {actionMessage}
        </p>
      ) : null}

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <div className="flex flex-col gap-5">
          <SectionCard title="Listing details">
            <div className="flex flex-col gap-5 sm:flex-row">
              {listingImage ? (
                <div className="h-40 w-full shrink-0 overflow-hidden rounded-lg bg-muted sm:w-48">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={listingImage}
                    alt={listingTitle}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-40 w-full shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground sm:w-48">
                  <Package size={28} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h3 className="break-words text-lg font-extrabold">
                  {listingTitle}
                </h3>
                <p className="mt-1 text-xl font-extrabold text-primary">
                  {formatTaka(listingPrice)}
                </p>
                {listing?.description ? (
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                    {listing.description}
                  </p>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  {listing?.condition ? (
                    <span className="rounded-full bg-muted px-2.5 py-1 font-bold text-muted-foreground">
                      {formatCondition(listing.condition)}
                    </span>
                  ) : null}
                  {listing?.location ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 font-bold text-muted-foreground">
                      <MapPin size={12} /> {listing.location}
                    </span>
                  ) : null}
                  {listing?.categoryName ? (
                    <span className="rounded-full bg-muted px-2.5 py-1 font-bold text-muted-foreground">
                      {listing.categoryName}
                    </span>
                  ) : null}
                </div>
                {order.listingId ? (
                  <Link
                    href={`/listings/${order.listingId}`}
                    className="mt-4 inline-flex text-sm font-bold text-primary"
                  >
                    View listing page
                  </Link>
                ) : null}
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Order timeline">
            {timeline.length ? (
              <ol className="relative flex flex-col gap-5 border-l border-border pl-5">
                {timeline.map((entry, index) => (
                  <li
                    key={`${entry.status || "status"}-${entry.changedAt || index}-${index}`}
                    className="relative"
                  >
                    <span
                      className={`absolute -left-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white ${
                        index === timeline.length - 1
                          ? "bg-primary"
                          : "bg-muted-foreground/40"
                      }`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="capitalize">
                        {STATUS_COPY[entry.status || ""] ||
                          entry.status ||
                          "Update"}
                      </strong>
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(entry.changedAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {actorLabel(entry)}
                    </p>
                    {entry.note ? (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {entry.note}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState text="No status updates yet." />
            )}
          </SectionCard>
        </div>

        <div className="flex flex-col gap-5">
          <SectionCard title="Payment summary">
            <DetailRow label="Amount">
              {formatTaka(order.amount)}
            </DetailRow>
            <DetailRow label="Payment status">
              {order.paymentStatus ? (
                <StatusPill value={order.paymentStatus} />
              ) : (
                "—"
              )}
            </DetailRow>
            <DetailRow label="Order status">
              {order.status ? <StatusPill value={order.status} /> : "—"}
            </DetailRow>
            <DetailRow label="Paid on">
              {order.payment?.paidAt
                ? formatDate(order.payment.paidAt)
                : "—"}
            </DetailRow>
            <DetailRow label="Payment method">{paymentMethod}</DetailRow>
            <DetailRow label="Transaction ID">
              {order.payment?.transactionId || "—"}
            </DetailRow>
            <DetailRow label="Receipt number">
              {order.receiptNumber || "—"}
            </DetailRow>

            {canDownloadReceipt ? (
              <button
                type="button"
                disabled={downloading}
                onClick={() => void downloadReceipt()}
                className="btn-primary mt-5 w-full justify-center text-sm disabled:opacity-60"
              >
                <Download size={16} />
                {downloading
                  ? "Preparing receipt..."
                  : "Download payment receipt"}
              </button>
            ) : (
              <p className="mt-4 text-xs leading-5 text-muted-foreground">
                A payment receipt becomes available after payment is
                confirmed.
              </p>
            )}
          </SectionCard>

          <SectionCard title="Seller information">
            {order.seller ? (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-secondary p-2 text-primary">
                    <Store size={18} />
                  </span>
                  <div className="min-w-0">
                    <strong className="block break-words">
                      {order.seller.businessName ||
                        order.seller.name ||
                        "Seller"}
                    </strong>
                    {order.seller.businessName && order.seller.name ? (
                      <span className="text-xs text-muted-foreground">
                        {order.seller.name}
                      </span>
                    ) : null}
                  </div>
                </div>
                {order.seller.email ? (
                  <DetailRow label="Email">{order.seller.email}</DetailRow>
                ) : null}
              </div>
            ) : (
              <EmptyState text="Seller information is unavailable." />
            )}
          </SectionCard>

          <SectionCard title="Delivery details">
            <DetailRow label="Recipient">
              {order.recipientName || "—"}
            </DetailRow>
            <DetailRow label="Phone">
              {order.recipientPhone || "—"}
            </DetailRow>
            <DetailRow label="Shipping address">
              {order.shippingAddress || "—"}
            </DetailRow>
          </SectionCard>

          {order.buyer && dashboardRole !== "user" ? (
            <SectionCard title="Buyer information">
              <DetailRow label="Name">
                {order.buyer.name || "—"}
              </DetailRow>
              <DetailRow label="Email">
                {order.buyer.email || "—"}
              </DetailRow>
            </SectionCard>
          ) : null}

          {canDeliver || canReview || order.review ? (
            <SectionCard title="Actions">
              <div className="flex flex-col gap-4">
                {canDeliver ? (
                  <button
                    type="button"
                    disabled={actionBusy === "deliver"}
                    onClick={() => void markDelivered()}
                    className="btn-primary w-full justify-center text-sm disabled:opacity-60"
                  >
                    <CheckCircle2 size={16} />
                    {actionBusy === "deliver"
                      ? "Updating..."
                      : "Mark as delivered"}
                  </button>
                ) : null}

                {canReview ? (
                  reviewOpen ? (
                    <form
                      onSubmit={(event) => void submitReview(event)}
                      className="flex flex-col gap-3 rounded-lg bg-muted p-4"
                    >
                      <div className="flex items-center gap-2">
                        <Star size={16} className="text-[#cf941e]" />
                        <label className="flex items-center gap-2 text-sm font-bold">
                          Rating
                          <select
                            className="field w-auto py-2"
                            value={rating}
                            onChange={(event) =>
                              setRating(event.target.value)
                            }
                          >
                            {[5, 4, 3, 2, 1].map((value) => (
                              <option key={value} value={value}>
                                {value}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <textarea
                        required
                        rows={3}
                        maxLength={1000}
                        className="field"
                        placeholder="Share your experience with this order..."
                        value={comment}
                        onChange={(event) => setComment(event.target.value)}
                      />
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="submit"
                          disabled={submittingReview}
                          className="btn-primary self-start"
                        >
                          {submittingReview
                            ? "Submitting..."
                            : "Submit review"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setReviewOpen(false)}
                          className="btn-outline self-start"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReviewOpen(true)}
                      className="btn-outline w-full justify-center text-sm"
                    >
                      <Star size={16} /> Leave a review
                    </button>
                  )
                ) : null}

                {order.review && !order.review.isRemoved ? (
                  <div className="rounded-lg bg-muted p-4">
                    <div className="flex items-center gap-2">
                      <Star size={16} className="text-[#cf941e]" />
                      <strong>{order.review.rating} / 5 stars</strong>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {order.review.comment || "No comment."}
                    </p>
                    {order.review.createdAt ? (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {formatDate(order.review.createdAt)}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </SectionCard>
          ) : null}
        </div>
      </div>
    </main>
  );
}
