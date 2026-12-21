import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BottomNavShell } from "@/components/bottom-nav-shell";
import { PreferencesProvider } from "@/components/preferences-provider";
import { ProfilePreferencesSync } from "@/components/profile-preferences-sync";
import { PwaRegister } from "@/components/pwa-register";
import { NavigationProgress } from "@/components/navigation-progress";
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
    "Belajar bahasa Jepang terstruktur (JLPT N5–N4): Flashcard 3D, Audio Neural HD, pemutar dialog Kaiwa, Dojo Huruf Kana, Kanvas Kanji, dan Ujian Akbar terverifikasi server.",
  keywords: [
    "belajar bahasa jepang",
    "JLPT N5",
    "JLPT N4",
    "hiragana katakana",
    "kanji N5",
    "latihan menulis kanji",
    "kursus bahasa jepang online",
    "Minna no Nihongo",
  ],
  category: "education",
  alternates: {
    canonical: "/",
  },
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
    url: "/",
    siteName: "Belajar Nihongo",
    title: "Belajar Nihongo — Platform Interaktif Persiapan JLPT N5–N4",
    description:
      "Kurikulum bahasa Jepang lengkap dengan Flashcard 3D, Audio Neural HD, dialog Kaiwa, Kanvas Goresan Kanji, Dojo Kana, dan evaluasi ketat berstandar JLPT.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Belajar Nihongo — Persiapan JLPT N5–N4",
    description:
      "Belajar bahasa Jepang terstruktur dengan Flashcard 3D, Audio Neural HD, Kanvas Kanji, Kaiwa, Dojo Kana, dan Ujian Akbar JLPT N5.",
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
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg dark:focus:bg-brand-300 dark:focus:text-slate-950"
        >
          Lewati ke konten utama
        </a>
        <PreferencesProvider>
          <Suspense fallback={null}>
            <NavigationProgress />
          </Suspense>
          <PwaRegister />
          <Suspense fallback={null}>
            <ProfilePreferencesSync />
          </Suspense>
          <SiteHeader />
          <main id="main-content" className="flex w-full min-w-0 flex-1 flex-col">
            {children}
          </main>
          <SiteFooter />
          <Suspense fallback={null}>
            <BottomNavShell />
          </Suspense>
        </PreferencesProvider>
      </body>
    </html>
  );
}
