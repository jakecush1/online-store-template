import type { Metadata } from "next";
import localFont from "next/font/local";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { site, siteUrl } from "@/lib/site";
import "./globals.css";

// Fonts: Fraunces for headings, Figtree for everything else. Both are open
// source and the files live in app/fonts, so the site never depends on an
// outside font service. To change a font, drop a .woff2 file in app/fonts
// and point "src" at it.
const heading = localFont({
  src: "./fonts/fraunces.woff2",
  variable: "--font-heading",
  weight: "100 900",
  display: "swap",
});
const body = localFont({
  src: "./fonts/figtree.woff2",
  variable: "--font-body",
  weight: "300 900",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${site.name} | ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { siteName: site.name, type: "website", locale: "en_CA" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-CA" className={`${heading.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <a href="#main" className="btn btn-primary sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50">
          Skip to content
        </a>
        <AnnouncementBar />
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
        <CartDrawer />
      </body>
    </html>
  );
}
