import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Belajar Nihongo — Persiapan JLPT N5–N4",
    short_name: "Belajar Nihongo",
    description:
      "Platform belajar bahasa Jepang terstruktur 50 bab (JLPT N5–N4): Flashcard 3D, Audio Neural HD, dialog Kaiwa, Dojo Kana, Kanji, dan Ujian Akbar terverifikasi server.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f1efe9",
    theme_color: "#1e3d62",
    lang: "id",
    categories: ["education", "books"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "Kurikulum 50 Bab",
        short_name: "Kurikulum",
        url: "/bab",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Dojo Huruf Kana",
        short_name: "Dojo Kana",
        url: "/kana",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Ujian Akbar JLPT N5",
        short_name: "Ujian N5",
        url: "/bab/ujian-n5",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Dashboard Belajar",
        short_name: "Dashboard",
        url: "/dashboard",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
