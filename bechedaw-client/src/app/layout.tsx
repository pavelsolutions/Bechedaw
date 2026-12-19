import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/marketplace/navbar";
import { Footer } from "@/components/marketplace/footer";
import { Assistant } from "@/components/marketplace/assistant";
import { WishlistProvider } from "@/components/marketplace/wishlist-provider";
import { Toaster } from "@/components/ui/toast";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bechedaw.com | Good finds, better stories",
  description:
    "Discover, buy, and sell pre-loved goods with your community across Bangladesh.",
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Toaster>
          <WishlistProvider>
            <Navbar />
            <div className="flex-1">{children}</div>
            <Assistant />
            <Footer />
          </WishlistProvider>
        </Toaster>
      </body>
    </html>
  );
}
