"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, CircleX, LoaderCircle } from "lucide-react";
import { apiJson } from "@/lib/api-client";
import { BrandLoader } from "@/components/marketplace/loading";
import { toast } from "@/components/ui/toast";

type VerificationResult = {
  sessionId: string;
  retryCount: number;
  kind: "success" | "error";
  message: string;
  canRetry: boolean;
};

function PaymentReturnContent() {
  const searchParams = useSearchParams();
  const status = searchParams.get("status");
  const sessionId = searchParams.get("session_id");
  const [retryCount, setRetryCount] = useState(0);
  const [verificationResult, setVerificationResult] =
    useState<VerificationResult | null>(null);

  useEffect(() => {
    let active = true;

    if (status !== "success" || !sessionId) {
      return () => {
        active = false;
      };
    }

    void apiJson<{ orderId: string; paymentStatus: string }>(
      `/payments/checkout/complete?session_id=${encodeURIComponent(sessionId)}`,
    ).then((result) => {
      if (!active) return;
      if (result.ok && result.data?.paymentStatus === "paid") {
        setVerificationResult({
          sessionId,
          retryCount,
          kind: "success",
          message: "Payment successful. Your order is now marked as paid.",
          canRetry: false,
        });
        toast.add({
          id: `payment-verification-${sessionId}-${retryCount}`,
          title: "Payment successful",
          description: "Your order is now marked as paid.",
          type: "success",
        });
      } else {
        const rateLimited = result.status === 429;
        const message = rateLimited
          ? "Payment verification was rate-limited after repeated requests. Wait for the API limit to reset, then refresh this page or check My orders."
          : result.error ||
            "We couldn't confirm the payment yet. Please try again or check My orders.";
        setVerificationResult({
          sessionId,
          retryCount,
          kind: "error",
          message,
          canRetry: !rateLimited,
        });
        toast.add({
          id: `payment-verification-${sessionId}-${retryCount}`,
          title: rateLimited
            ? "Payment verification delayed"
            : "Payment not confirmed",
          description: message,
          type: rateLimited ? "warning" : "error",
        });
      }
    });

    return () => {
      active = false;
    };
  }, [status, sessionId, retryCount]);

  useEffect(() => {
    if (status === "cancelled") {
      toast.add({
        id: "payment-cancelled",
        title: "Payment cancelled",
        description: "Your payment was cancelled. No payment was completed.",
        type: "warning",
      });
    } else if (status !== "success" || !sessionId) {
      toast.add({
        id: "payment-invalid",
        title: "Payment status unavailable",
        description: "We couldn't verify this payment. Please check My orders.",
        type: "error",
      });
    }
  }, [status, sessionId]);

  const state =
    status === "cancelled"
      ? {
          kind: "cancelled" as const,
          message: "Your payment was cancelled. No payment was completed.",
        }
      : status !== "success" || !sessionId
        ? {
            kind: "error" as const,
            message: "We couldn't verify this payment. Please check My orders.",
          }
        : verificationResult?.sessionId === sessionId &&
            verificationResult.retryCount === retryCount
          ? verificationResult
          : {
              kind: "checking" as const,
              message: "Verifying your payment with Stripe...",
            };

  const icon =
    state.kind === "checking" ? (
      <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
    ) : state.kind === "success" ? (
      <CheckCircle2 className="h-12 w-12 text-emerald-600" />
    ) : state.kind === "cancelled" ? (
      <CircleX className="h-12 w-12 text-muted-foreground" />
    ) : (
      <AlertCircle className="h-12 w-12 text-destructive" />
    );
  const heading =
    state.kind === "checking"
      ? "Checking payment"
      : state.kind === "success"
        ? "Payment complete"
        : state.kind === "cancelled"
          ? "Payment cancelled"
          : "Payment status unavailable";

  return (
    <main className="flex min-h-[65vh] items-center justify-center px-4 py-16">
      <section className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="mb-5 flex justify-center">{icon}</div>
        <h1 className="text-2xl font-bold text-foreground">{heading}</h1>
        <p
          role={state.kind === "error" ? "alert" : "status"}
          className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground"
        >
          {state.message}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {state.kind === "error" &&
          sessionId &&
          verificationResult?.sessionId === sessionId &&
          verificationResult.retryCount === retryCount &&
          verificationResult.canRetry ? (
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Try verification again
            </button>
          ) : null}
          <Link
            href="/dashboard/user?tab=orders"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            Return to My orders
          </Link>
        </div>
      </section>
    </main>
  );
}

// Payment Return Page
export default function PaymentReturnPage() {
  return (
    <Suspense
      fallback={
        <main className="container-main grid min-h-[65vh] place-items-center px-4 py-16">
          <BrandLoader
            label="Checking your payment..."
            hint="Just a moment while we confirm the latest status of your order."
          />
        </main>
      }
    >
      <PaymentReturnContent />
    </Suspense>
  );
}
