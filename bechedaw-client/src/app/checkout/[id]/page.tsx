"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, CircleCheck, MapPin } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { apiJson, apiRequest } from "@/lib/api-client";
import { API_BASE_URL } from "@/lib/api";
import { formatCondition, formatTaka } from "@/lib/format";
import type { Listing } from "@/lib/types";
import { toast } from "@/components/ui/toast";

export default function CheckoutPage() {
  const routeParams = useParams<{ id: string }>();
  const listingId = String(routeParams?.id ?? "");
  const { data: session, isPending } = useSession();

  const [listing, setListing] = useState<Listing | null | undefined>(undefined);
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState<{ _id: string } | null>(null);
  const [payError, setPayError] = useState("");
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!listingId) return;
    let cancelled = false;
    fetch(`${API_BASE_URL}/listings/${encodeURIComponent(listingId)}`)
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null)
      .then((result) => {
        if (cancelled) return;
        setListing(result?.data ?? null);
      });
    return () => {
      cancelled = true;
    };
  }, [listingId]);

  const sessionUserId = session?.user?.id;
  const sessionUserName = session?.user?.name ?? "";

  useEffect(() => {
    if (!sessionUserId) return;
    let cancelled = false;
    apiJson<{ name?: string; phone?: string; address?: string }>(
      "/users/me",
    ).then((result) => {
      if (cancelled || !result.ok || !result.data) return;
      setRecipientName(
        (current) => current || result.data?.name || sessionUserName,
      );
      setRecipientPhone((current) => current || result.data?.phone || "");
      setAddress((current) => current || result.data?.address || "");
    });
    return () => {
      cancelled = true;
    };
  }, [sessionUserId, sessionUserName]);

  const placeOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await apiRequest("/orders", {
        method: "POST",
        body: JSON.stringify({
          listingId,
          recipientName: recipientName.trim(),
          recipientPhone: recipientPhone.trim(),
          shippingAddress: address.trim(),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          result?.error?.message || "The order could not be placed.";
        setError(message);
        toast.add({
          title: "Order not placed",
          description: message,
          type: "error",
        });
        return;
      }
      const created = result?.data as { _id?: string } | undefined;
      if (created?._id) {
        setOrder({ _id: String(created._id) });
        toast.add({
          title: "Order placed",
          description: "Complete payment to confirm your order.",
          type: "success",
        });
      }
    } catch {
      setError("The order could not be placed.");
      toast.add({
        title: "Order not placed",
        description: "The order could not be placed.",
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const payNow = async () => {
    if (!order) return;
    setPayError("");
    setPaying(true);
    try {
      const response = await apiRequest("/payments/checkout", {
        method: "POST",
        body: JSON.stringify({ orderId: order._id }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          result?.error?.message ||
          "Payment could not be started right now. You can try again from My orders.";
        setPayError(message);
        toast.add({
          title: "Payment not started",
          description: message,
          type: "error",
        });
        return;
      }
      const checkoutUrl = result?.data?.checkoutUrl;
      if (typeof checkoutUrl === "string" && checkoutUrl) {
        toast.add({
          title: "Redirecting to payment",
          description: "Complete your payment on the secure checkout page.",
          type: "info",
        });
        window.location.href = checkoutUrl;
      } else {
        setPayError("Payment could not be started right now.");
        toast.add({
          title: "Payment not started",
          description: "Payment could not be started right now.",
          type: "error",
        });
      }
    } catch {
      setPayError("Payment could not be started right now.");
      toast.add({
        title: "Payment not started",
        description: "Payment could not be started right now.",
        type: "error",
      });
    } finally {
      setPaying(false);
    }
  };

  if (isPending) {
    return (
      <main className="container-main py-20">
        <div className="h-72 animate-pulse rounded-xl bg-muted" />
      </main>
    );
  }

  if (!session) {
    return (
      <main className="container-main py-20">
        <h1 className="text-3xl font-extrabold">Log in to continue</h1>
        <p className="mt-3 text-muted-foreground">
          Sign in to complete your purchase and keep track of your orders.
        </p>
        <Link href="/login" className="btn-primary mt-6">
          Log in <ArrowRight size={16} />
        </Link>
      </main>
    );
  }

  if (listing === undefined) {
    return (
      <main className="container-main py-20">
        <div className="h-72 animate-pulse rounded-xl bg-muted" />
      </main>
    );
  }

  if (listing === null) {
    return (
      <main className="container-main py-20 text-center">
        <div className="section-kicker">NOT FOUND</div>
        <h1 className="mt-3 text-3xl font-extrabold">
          We couldn’t find that listing.
        </h1>
        <Link href="/browse" className="btn-primary mt-6">
          Browse listings <ArrowRight size={16} />
        </Link>
      </main>
    );
  }

  if (order) {
    return (
      <main className="container-main py-20 text-center">
        <CircleCheck className="mx-auto text-primary" size={48} />
        <h1 className="mt-5 text-3xl font-extrabold">Your order is placed!</h1>
        <p className="mt-3 text-muted-foreground">
          We’ve saved your order. Complete payment to confirm it.
        </p>
        <p className="mt-5 font-bold">
          {listing.title} · {formatTaka(listing.price)}
        </p>
        {payError ? (
          <p role="alert" className="mx-auto mt-4 max-w-md text-sm text-destructive">
            {payError}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            disabled={paying}
            onClick={() => void payNow()}
            className="btn-primary"
          >
            {paying ? "Starting payment..." : "Pay now"} <ArrowRight size={16} />
          </button>
          <Link href="/dashboard/user?tab=orders" className="btn-outline">
            View my orders
          </Link>
        </div>
      </main>
    );
  }

  const image = listing.images?.[0];

  return (
    <main className="container-main py-12">
      <div className="section-kicker">ALMOST THERE</div>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Checkout</h1>
      <p className="mt-2 text-muted-foreground">
        Add your contact and delivery details to place your order.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <form
          onSubmit={placeOrder}
          className="flex flex-col gap-4 rounded-xl border border-border bg-white p-6"
        >
          <div>
            <h2 className="text-lg font-extrabold">Delivery details</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Who should receive this find, and where?
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Full name</span>
              <input
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
                value={recipientName}
                onChange={(event) => setRecipientName(event.target.value)}
                className="field"
                placeholder="Your full name"
              />
            </label>
            <label>
              <span className="label">Phone</span>
              <input
                required
                type="tel"
                inputMode="tel"
                minLength={6}
                maxLength={20}
                autoComplete="tel"
                value={recipientPhone}
                onChange={(event) => setRecipientPhone(event.target.value)}
                className="field"
                placeholder="+880 1XXX XXXXXX"
              />
            </label>
          </div>
          <label>
            <span className="label">Delivery address</span>
            <textarea
              required
              rows={4}
              maxLength={500}
              autoComplete="street-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className="field"
              placeholder="House, road, area, city"
            />
          </label>
          {error ? (
            <p
              role="alert"
              className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary self-start"
          >
            {submitting ? "Placing order..." : "Place order"}{" "}
            <ArrowRight size={16} />
          </button>
        </form>

        <aside className="h-fit rounded-xl bg-secondary p-6">
          <h2 className="text-lg font-extrabold">Order summary</h2>
          <div className="mt-4 flex gap-4">
            <div className="size-24 shrink-0 overflow-hidden rounded-xl bg-muted">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={image}
                  alt={listing.title}
                  className="size-full object-cover"
                />
              ) : null}
            </div>
            <div className="min-w-0">
              <p className="line-clamp-2 font-extrabold">{listing.title}</p>
              <p className="mt-1 text-xs capitalize text-muted-foreground">
                {formatCondition(listing.condition)}
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin size={12} /> {listing.location}
              </p>
            </div>
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
            <span className="text-sm text-muted-foreground">Total</span>
            <strong className="text-xl text-primary">
              {formatTaka(listing.price)}
            </strong>
          </div>
        </aside>
      </div>
    </main>
  );
}
