import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NotFoundPage() {
  return (
    <main className="container-main py-28 text-center">
      <div className="section-kicker">NOT FOUND</div>
      <h1 className="mt-3 text-4xl font-extrabold">
        We couldn’t find that page.
      </h1>
      <p className="mt-3 text-muted-foreground">
        Let&apos;s get you back to the good stuff.
      </p>
      <Link href="/" className="btn-primary mt-6">
        Back to home <ArrowRight size={16} />
      </Link>
    </main>
  );
}
