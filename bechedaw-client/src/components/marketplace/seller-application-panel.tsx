"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { apiJson } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import type { SellerApplication } from "@/lib/types";
import { StatusPill } from "@/components/marketplace/dashboard-ui";
import { toast } from "@/components/ui/toast";

export function SellerApplicationPanel({
  approvedSeller = false,
}: {
  approvedSeller?: boolean;
}) {
  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [reapply, setReapply] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (approvedSeller) {
      setLoaded(true);
      return;
    }
    let cancelled = false;
    apiJson<SellerApplication | null>("/seller-applications/me").then((result) => {
      if (cancelled) return;
      if (result.ok) setApplication(result.data ?? null);
      else {
        const message = result.error || "Could not load your application.";
        setError(message);
        toast.add({
          title: "Application not loaded",
          description: message,
          type: "error",
        });
      }
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [approvedSeller]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setSubmitting(true);

    const form = new FormData(event.currentTarget);
    const result = await apiJson<SellerApplication>("/seller-applications", {
      method: "POST",
      body: JSON.stringify({
        businessName: String(form.get("businessName") ?? "").trim(),
        businessDescription: String(form.get("businessDescription") ?? "").trim(),
        nidOrDocument: String(form.get("nidOrDocument") ?? "").trim(),
      }),
    });

    setSubmitting(false);
    if (!result.ok) {
      const message = result.error || "Application could not be submitted.";
      setError(message);
      toast.add({
        title: "Application not submitted",
        description: message,
        type: "error",
      });
      return;
    }
    setApplication(result.data ?? null);
    setReapply(false);
    setMessage("Application submitted successfully.");
    toast.add({
      title: "Application submitted",
      description: "Our team will review your seller application soon.",
      type: "success",
    });
  };

  if (approvedSeller) {
    return (
      <div className="rounded-lg border border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">Seller status</p>
            <strong className="mt-1 block">You’re an approved seller.</strong>
          </div>
          <StatusPill value="approved" />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Head to your seller dashboard to create listings and manage orders.
        </p>
        <Link href="/dashboard/seller" className="btn-primary mt-4 text-xs">
          Open seller dashboard
        </Link>
      </div>
    );
  }

  if (!loaded) {
    return <div className="h-24 animate-pulse rounded-lg bg-muted" />;
  }

  const showForm = !application || application.status === "rejected" || reapply;

  return (
    <div className="flex flex-col gap-5">
      {application ? (
        <div className="rounded-lg border border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Application status</p>
              <strong className="mt-1 block">
                {application.businessName || "Seller application"}
              </strong>
              {application.createdAt ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  Submitted {formatDate(application.createdAt)}
                </p>
              ) : null}
            </div>
            <StatusPill value={application.status || "pending"} />
          </div>
          {application.businessDescription ? (
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {application.businessDescription}
            </p>
          ) : null}
          {application.reviewNote ? (
            <p className="mt-3 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
              Note from our team: {application.reviewNote}
            </p>
          ) : null}
          {(application.status === "pending" || application.status === "approved") && (
            <p className="mt-3 text-sm text-muted-foreground">
              {application.status === "pending"
                ? "Your application is being reviewed by our team."
                : "You’re an approved seller. Visit your seller dashboard to manage listings."}
            </p>
          )}
          {application.status === "approved" ? (
            <Link href="/dashboard/seller" className="btn-primary mt-4 text-xs">
              Open seller dashboard
            </Link>
          ) : null}
        </div>
      ) : null}

      {showForm ? (
        <form onSubmit={submit} className="flex flex-col gap-4">
          {application?.status === "rejected" ? (
            <p className="text-sm text-muted-foreground">
              You can update your details and submit a new application below.
            </p>
          ) : null}
          <label>
            <span className="label">Business or shop name</span>
            <input
              required
              name="businessName"
              maxLength={120}
              className="field"
              placeholder="e.g. Nadia Finds"
            />
          </label>
          <label>
            <span className="label">Tell us what you sell</span>
            <textarea
              required
              name="businessDescription"
              maxLength={2000}
              rows={4}
              className="field"
              placeholder="Share a little about the things you’ll be listing."
            />
          </label>
          <label>
            <span className="label">Private NID/document reference</span>
            <input
              required
              name="nidOrDocument"
              className="field"
              placeholder="Internal document reference"
            />
            <span className="mt-1 block text-xs text-muted-foreground">
              Please don’t paste a public link or upload a public document URL.
            </span>
          </label>

          {error ? (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {message ? <p className="text-sm text-primary">{message}</p> : null}

          <button type="submit" disabled={submitting} className="btn-primary self-start">
            {submitting ? "Submitting..." : "Submit application"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
