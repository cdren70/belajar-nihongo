import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BottomNavShell } from "@/components/bottom-nav-shell";
import { PreferencesProvider } from "@/components/preferences-provider";
import { ProfilePreferencesSync } from "@/components/profile-preferences-sync";
import { PwaRegister } from "@/components/pwa-register";
import { getCanonicalSiteUrl } from "@/lib/security/origin";
import "./globals.css";

const siteUrl = getCanonicalSiteUrl();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1efe9" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1019" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Belajar Nihongo",
  title: {
    default: "Belajar Nihongo: Platform Interaktif Persiapan JLPT N5–N4",
    template: "%s | Belajar Nihongo",
  },
  description:
    "Belajar bahasa Jepang terstruktur 50 bab (JLPT N5–N4): Flashcard 3D, Audio Neural HD, pemutar dialog Kaiwa, Dojo Huruf Kana, Kanji, dan Ujian Akbar terverifikasi server.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Belajar Nihongo",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Belajar Nihongo",
    title: "Belajar Nihongo — Platform Interaktif Persiapan JLPT N5–N4",
    description:
      "Kurikulum bahasa Jepang 50 bab lengkap dengan Flashcard 3D, Audio Neural HD, dialog Kaiwa, Dojo Kana, dan evaluasi ketat berstandar JLPT.",
    images: [
      {
        url: "/icons/icon-512.png",
        width: 512,
        height: 512,
        alt: "Logo Belajar Nihongo",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Belajar Nihongo — Persiapan JLPT N5–N4",
    description:
      "Belajar bahasa Jepang terstruktur dengan Flashcard 3D, Audio Neural HD, Kaiwa, Dojo Kana, dan Ujian Akbar JLPT N5.",
    images: ["/icons/icon-512.png"],
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('bn_theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <PreferencesProvider>
          <PwaRegister />
          <Suspense fallback={null}>
            <ProfilePreferencesSync />
          </Suspense>
          <SiteHeader />
          <main className="flex w-full min-w-0 flex-1 flex-col">{children}</main>
          <SiteFooter />
          <Suspense fallback={null}>
            <BottomNavShell />
          </Suspense>
        </PreferencesProvider>
      </body>
    </html>
  );
}
