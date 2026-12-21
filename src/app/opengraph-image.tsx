import { ImageResponse } from "next/og";

export const alt = "Belajar Nihongo — Platform Interaktif Persiapan JLPT N5–N4";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 68px",
          background:
            "linear-gradient(135deg, #0e1c2e 0%, #183150 52%, #1e3d62 100%)",
          color: "#f8fafc",
          fontFamily: "system-ui, -apple-system, sans-serif",
          position: "relative",
        }}
      >
        {/* Header Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <svg
            width="64"
            height="64"
            viewBox="0 0 64 64"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect width="64" height="64" rx="16" fill="#f1efe9" />
            {/* Ikon geometris Kanji 日 bebas dependensi font eksternal */}
            <rect
              x="19"
              y="16"
              width="24"
              height="32"
              rx="3"
              fill="none"
              stroke="#183150"
              strokeWidth="4.5"
            />
            <line
              x1="19"
              y1="32"
              x2="43"
              y2="32"
              stroke="#183150"
              strokeWidth="4"
            />
            <circle cx="51" cy="13" r="6" fill="#c79558" />
          </svg>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "28px", fontWeight: 800, letterSpacing: "-0.02em" }}>
              Belajar Nihongo
            </span>
            <span style={{ fontSize: "17px", color: "#b9cde6", fontWeight: 500 }}>
              Platform Interaktif Persiapan JLPT N5–N4
            </span>
          </div>
        </div>

        {/* Headline Utama */}
        <div style={{ display: "flex", flexDirection: "column", maxWidth: "960px", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              alignSelf: "flex-start",
              padding: "8px 18px",
              borderRadius: "999px",
              background: "rgba(231, 213, 188, 0.16)",
              border: "1px solid rgba(231, 213, 188, 0.38)",
              color: "#f4ece0",
              fontSize: "17px",
              fontWeight: 600,
            }}
          >
            Kurikulum Terstruktur · Bahasa Indonesia
          </div>

          <div
            style={{
              fontSize: "58px",
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              color: "#ffffff",
            }}
          >
            Belajar Bahasa Jepang Lebih Terarah &amp; Interaktif.
          </div>

          <div
            style={{
              fontSize: "23px",
              lineHeight: 1.45,
              color: "#dce6f2",
              fontWeight: 400,
            }}
          >
            Flashcard 3D, Audio Neural HD Multi-Suara, Kanvas Goresan Kanji, Dojo Kana,
            hingga Ujian Akbar JLPT N5 terverifikasi server.
          </div>
        </div>

        {/* Footer Highlight Badges */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(185, 205, 230, 0.22)",
            paddingTop: "24px",
          }}
        >
          <div style={{ display: "flex", gap: "14px" }}>
            {[
              "25 Bab JLPT N5",
              "1.500+ Soal Kuis",
              "125 Kanji + Kanvas",
              "Audio HD Azure",
            ].map((label) => (
              <div
                key={label}
                style={{
                  padding: "8px 16px",
                  borderRadius: "12px",
                  background: "rgba(255, 255, 255, 0.09)",
                  border: "1px solid rgba(255, 255, 255, 0.16)",
                  fontSize: "16px",
                  fontWeight: 600,
                  color: "#eef3f9",
                }}
              >
                {label}
              </div>
            ))}
          </div>

          <div style={{ fontSize: "18px", color: "#d9b88c", fontWeight: 700 }}>
            belajar-nihongo-pi.vercel.app
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
