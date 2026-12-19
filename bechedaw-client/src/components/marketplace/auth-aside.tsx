import Link from "next/link";
import { ArrowRight } from "lucide-react";

type AuthAsideProps = {
  kicker: string;
  title: string;
  copy: string;
  links: { href: string; label: string; detail: string }[];
};

export function AuthAside({ kicker, title, copy, links }: AuthAsideProps) {
  return (
    <div className="rounded-2xl bg-secondary p-8 md:mt-8">
      <span className="section-kicker">{kicker}</span>
      <h2 className="mt-2 text-2xl font-extrabold">{title}</h2>
      <p className="mt-2 leading-6 text-muted-foreground">{copy}</p>
      <div className="mt-6 flex flex-col gap-2">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex items-center justify-between gap-2 rounded-lg bg-white p-3 text-left"
          >
            <span>
              <strong className="block text-sm">{link.label}</strong>
              <span className="text-xs text-muted-foreground">
                {link.detail}
              </span>
            </span>
            <ArrowRight size={16} className="text-primary" />
          </Link>
        ))}
      </div>
    </div>
  );
}
