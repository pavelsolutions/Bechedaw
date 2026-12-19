"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useSession } from "@/lib/auth-client";

export default function BecomeASellerPage() {
  const { data: session } = useSession();

  return (
    <main className="container-main max-w-3xl py-16">
      <div className="section-kicker">THE BECHEDAW COMMUNITY</div>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight">
        Become a seller
      </h1>
      <p className="mt-4 leading-7 text-muted-foreground">
        Turn the things you no longer use into someone else&apos;s next favorite.
        Create an account and apply to join our community of sellers.
      </p>
      <Link
        href={session ? "/dashboard/user/become-seller" : "/register"}
        className="btn-primary mt-6"
      >
        Get started <ArrowRight size={16} />
      </Link>
    </main>
  );
}
