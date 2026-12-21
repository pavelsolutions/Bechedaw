"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { apiJson, downloadOrderReceipt } from "@/lib/api-client";
import { formatDate, formatTaka } from "@/lib/format";
import type { Order, Review } from "@/lib/types";
import {
  EmptyState,
  SectionCard,
  StatusPill,
} from "@/components/marketplace/dashboard-ui";
import { ConfirmDialog } from "@/components/marketplace/confirm-dialog";
import { toast } from "@/components/ui/toast";

type OrdersPanelProps = {
  title: string;
  orders: Order[];
  reviews?: Review[];
  loading?: boolean;
  emptyText?: string;
  allowReview?: boolean;
  allowDeliver?: boolean;
  allowCancel?: boolean;
  allowPay?: boolean;
  allowShip?: boolean;
  readOnly?: boolean;
  bare?: boolean;
  detailsBasePath?: string;
  onRefreshOrders: () => Promise<void> | void;
  onRefreshReviews?: () => Promise<void> | void;
};

export function OrdersPanel({
  title,
  orders,
  reviews = [],
  loading = false,
  emptyText = "No orders here yet.",
  allowReview = false,
  allowDeliver = false,
  allowCancel = true,
  allowPay = true,
  allowShip = false,
  readOnly = false,
  bare = false,
  detailsBasePath,
  onRefreshOrders,
  onRefreshReviews,
}: OrdersPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [receiptBusyId, setReceiptBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [reviewOpenId, setReviewOpenId] = useState<string | null>(null);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [pendingCancel, setPendingCancel] = useState<Order | null>(null);

  const reviewed = (orderId: string) =>
    reviews.some((review) => String(review.orderId) === String(orderId));

  const resetFeedback = () => {
    setMessage("");
    setError("");
  };

  const cancelOrder = async (order: Order) => {
    resetFeedback();
    setBusyId(order._id);
    const result = await apiJson(`/orders/${order._id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "cancelled" }),
    });
    setBusyId(null);
    if (!result.ok) {
      const message = result.error || "The order could not be cancelled.";
      setError(message);
      toast.add({
        title: "Order not cancelled",
        description: message,
        type: "error",
      });
      return;
    }
    toast.add({
      title: "Order cancelled",
      description: "The order has been cancelled.",
      type: "success",
    });
    await onRefreshOrders();
  };

  const downloadReceipt = async (order: Order) => {
    resetFeedback();
    setReceiptBusyId(order._id);
    const result = await downloadOrderReceipt(order._id);
    setReceiptBusyId(null);
    if (!result.ok) {
      const message =
        result.error || "The payment receipt could not be downloaded.";
      setError(message);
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

  const confirmCancelOrder = async () => {
    if (!pendingCancel) return;
    const order = pendingCancel;
    await cancelOrder(order);
    setPendingCancel(null);
  };

  const payNow = async (order: Order) => {
    resetFeedback();
    setBusyId(order._id);
    const result = await apiJson<{
      checkoutUrl?: string;
      paymentStatus?: string;
    }>("/payments/checkout", {
      method: "POST",
      body: JSON.stringify({ orderId: order._id }),
    });
    if (result.ok && result.data?.checkoutUrl) {
      toast.add({
        title: "Redirecting to payment",
        description: "Complete your payment on the secure checkout page.",
        type: "info",
      });
      window.location.href = result.data.checkoutUrl;
      return;
    }
    setBusyId(null);
    if (result.ok && result.data?.paymentStatus === "paid") {
      setMessage("This payment is already confirmed.");
      toast.add({
        title: "Payment already confirmed",
        description: "This order is already marked as paid.",
        type: "info",
      });
      await onRefreshOrders();
      return;
    }
    const message =
      result.error ||
      "Payment could not be started right now. Please try again from My orders.";
    setError(message);
    toast.add({
      title: "Payment not started",
      description: message,
      type: "error",
    });
  };

  const markShipped = async (order: Order) => {
    resetFeedback();
    setBusyId(order._id);
    const result = await apiJson(`/orders/${order._id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "shipped" }),
    });
    setBusyId(null);
    if (!result.ok) {
      const message =
        result.error || "The order could not be marked as shipped.";
      setError(message);
      toast.add({
        title: "Could not update order",
        description: message,
        type: "error",
      });
      return;
    }
    setMessage("Order marked as shipped.");
    toast.add({
      title: "Order marked as shipped",
      description: "The buyer will see the updated order status.",
      type: "success",
    });
    await onRefreshOrders();
  };

  const markDelivered = async (order: Order) => {
    resetFeedback();
    setBusyId(order._id);
    const result = await apiJson(`/orders/${order._id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "delivered" }),
    });
    setBusyId(null);
    if (!result.ok) {
      const message =
        result.error || "The order could not be marked as delivered.";
      setError(message);
      toast.add({
        title: "Could not update order",
        description: message,
        type: "error",
      });
      return;
    }
    setMessage("Order marked as delivered. You can now leave a review.");
    toast.add({
      title: "Order marked as delivered",
      description: "You can now leave a review for this order.",
      type: "success",
    });
    await onRefreshOrders();
  };

  const submitReview = async (event: FormEvent<HTMLFormElement>, orderId: string) => {
    event.preventDefault();
    resetFeedback();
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
      setError(message);
      toast.add({
        title: "Review not submitted",
        description: message,
        type: "error",
      });
      return;
    }
    setReviewOpenId(null);
    setComment("");
    setRating("5");
    setMessage("Thanks for sharing your review!");
    toast.add({
      title: "Review submitted",
      description: "Thanks for sharing your review!",
      type: "success",
    });
    await onRefreshReviews?.();
  };

  const content = (
    <>
      {error ? (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      ) : null}
      {message ? <p className="mb-4 text-sm text-primary">{message}</p> : null}

      {loading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="skeleton h-14 rounded-lg" />
          ))}
        </div>
      ) : orders.length ? (
        <div className="flex flex-col divide-y divide-border">
          {orders.map((order) => {
            const canCancel =
              !readOnly && allowCancel && order.status === "pending";
            const canPay =
              !readOnly &&
              allowPay &&
              order.paymentStatus !== "paid" &&
              order.status !== "cancelled" &&
              order.status !== "refunded";
            const canShip =
              !readOnly && allowShip && order.status === "confirmed";
            const canDeliver =
              !readOnly && allowDeliver && order.status === "shipped";
            const isReviewed = reviewed(order._id);
            const busy = busyId === order._id;

            return (
              <div key={order._id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0">
                    <strong className="block truncate">
                      {order.listingTitle || "Listing"}
                    </strong>
                    <p className="mt-1 text-xs text-muted-foreground">
                      #{String(order._id).slice(-6)} · {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <strong>{formatTaka(order.amount)}</strong>
                    <StatusPill value={order.status} />
                    {order.paymentStatus ? (
                      <StatusPill value={order.paymentStatus} />
                    ) : null}
                    {detailsBasePath ? (
                      <Link
                        href={`${detailsBasePath}/${order._id}`}
                        className="text-xs font-bold text-primary"
                      >
                        View details
                      </Link>
                    ) : null}
                    {order.paymentStatus === "paid" ? (
                      <button
                        type="button"
                        disabled={receiptBusyId === order._id}
                        onClick={() => void downloadReceipt(order)}
                        className="text-xs font-bold text-primary disabled:opacity-60"
                      >
                        {receiptBusyId === order._id
                          ? "Preparing..."
                          : "Download receipt"}
                      </button>
                    ) : null}
                    {canCancel ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setPendingCancel(order)}
                        className="text-xs font-bold text-destructive"
                      >
                        Cancel
                      </button>
                    ) : null}
                    {canPay ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void payNow(order)}
                        className="text-xs font-bold text-primary"
                      >
                        Pay now
                      </button>
                    ) : null}
                    {canShip ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void markShipped(order)}
                        className="text-xs font-bold text-primary"
                      >
                        Mark as shipped
                      </button>
                    ) : null}
                    {canDeliver ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void markDelivered(order)}
                        className="text-xs font-bold text-primary"
                      >
                        Mark as delivered
                      </button>
                    ) : null}
                    {!readOnly &&
                    allowReview &&
                    order.status === "delivered" &&
                    !isReviewed ? (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewOpenId(
                            reviewOpenId === order._id ? null : order._id,
                          )
                        }
                        className="text-xs font-bold text-primary"
                      >
                        Leave review
                      </button>
                    ) : null}
                    {!readOnly && allowReview && isReviewed ? (
                      <span className="text-xs text-muted-foreground">Reviewed</span>
                    ) : null}
                  </div>
                </div>

                {!readOnly && reviewOpenId === order._id ? (
                  <form
                    onSubmit={(event) => void submitReview(event, order._id)}
                    className="mt-4 flex flex-col gap-3 rounded-lg bg-muted p-4"
                  >
                    <div className="flex items-center gap-2">
                      <Star size={16} className="text-[#cf941e]" />
                      <label className="flex items-center gap-2 text-sm font-bold">
                        Rating
                        <select
                          className="field w-auto py-2"
                          value={rating}
                          onChange={(event) => setRating(event.target.value)}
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
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="btn-primary self-start"
                    >
                      {submittingReview ? "Submitting..." : "Submit review"}
                    </button>
                  </form>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState text={emptyText} />
      )}
      <ConfirmDialog
        open={pendingCancel !== null}
        onOpenChange={(open) => {
          if (!open && busyId === null) setPendingCancel(null);
        }}
        title="Cancel order?"
        description={
          pendingCancel
            ? `Cancel the order for "${pendingCancel.listingTitle || "this listing"}"? This cannot be undone.`
            : ""
        }
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        destructive
        loading={busyId !== null && busyId === pendingCancel?._id}
        onConfirm={confirmCancelOrder}
      />
    </>
  );

  if (bare) return content;

  return <SectionCard title={title}>{content}</SectionCard>;
}
// Order Page
