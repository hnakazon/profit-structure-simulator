import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

const title = "収益構造シミュレーター｜経営戦略論";
const description = "WTP・価格・コスト・数量を動かし、価値創造、利益、損益分岐点、経験曲線を学ぶシミュレーター。";

export async function generateMetadata(): Promise<Metadata> {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  if (configuredSiteUrl) {
    const siteUrl = `${configuredSiteUrl.replace(/\/$/, "")}/`;
    const imageUrl = new URL("og.png", siteUrl).toString();

    return {
      metadataBase: new URL(siteUrl),
      title,
      description,
      openGraph: {
        title,
        description,
        type: "website",
        images: [{ url: imageUrl, width: 1200, height: 630, alt: "収益構造シミュレーターの損益分岐点グラフ" }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [imageUrl],
      },
    };
  }

  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const imageUrl = new URL("/og.png", `${protocol}://${host}`).toString();

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: imageUrl, width: 1200, height: 630, alt: "収益構造シミュレーターの損益分岐点グラフ" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
