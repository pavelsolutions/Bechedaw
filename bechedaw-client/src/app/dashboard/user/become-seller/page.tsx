"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import {
  DashboardLoading,
  SignInPrompt,
  UnauthorizedPanel,
} from "@/components/marketplace/dashboard-ui";
import { SellerApplicationPanel } from "@/components/marketplace/seller-application-panel";

export default function BecomeSellerPage() {
  const { data: session, isPending } = useSession();
  const user = session?.user as
    | { role?: string; sellerStatus?: string | null }
    | undefined;

  if (isPending) return <DashboardLoading />;
  if (!session || !user) return <SignInPrompt />;
  if (user.role === "admin") return <UnauthorizedPanel />;

  return (
    <main className="container-main max-w-3xl py-16">
      <div className="section-kicker">THE BECHEDAW COMMUNITY</div>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight">
        Become a seller
      </h1>
      <p className="mt-4 leading-7 text-muted-foreground">
        Turn the things you no longer use into someone else&apos;s next
        favorite. Tell us a little about what you&apos;d like to sell and our
        team will review your application.
      </p>

      <div className="mt-8 rounded-xl border border-border bg-white p-5 md:p-6">
        <h2 className="mb-5 text-lg font-extrabold">Seller application</h2>
        <SellerApplicationPanel
          approvedSeller={
            user.role === "seller" && user.sellerStatus === "approved"
          }
        />
      </div>

      <div className="mt-6 flex flex-wrap gap-4 text-sm font-bold">
        <Link
          href="/dashboard/user"
          className="inline-flex items-center gap-2 text-primary"
        >
          <ArrowLeft size={16} /> Back to dashboard
        </Link>
        <Link href="/browse" className="inline-flex items-center gap-2 text-primary">
          Browse listings <ArrowRight size={16} />
        </Link>
      </div>
    </main>
  );
}
