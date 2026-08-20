import type { Metadata } from "next";
import { headers } from "next/headers";
import "./canvas.css";

const title = "戦略分析キャンバス｜経営戦略論";
const description = "分析対象、外部環境、競争構造、経営資源、収益構造を根拠資料とともに統合する学習用キャンバス。";

export async function generateMetadata(): Promise<Metadata> {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  if (configuredSiteUrl) {
    const siteUrl = `${configuredSiteUrl.replace(/\/$/, "")}/`;
    const imageUrl = new URL("canvas-og.png", siteUrl).toString();

    return {
      metadataBase: new URL(siteUrl),
      title,
      description,
      openGraph: {
        title,
        description,
        type: "website",
        images: [{ url: imageUrl, width: 1200, height: 630, alt: "戦略分析キャンバスの統合マップ" }],
      },
      twitter: { card: "summary_large_image", title, description, images: [imageUrl] },
    };
  }

  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const imageUrl = new URL("/canvas-og.png", `${protocol}://${host}`).toString();

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: imageUrl, width: 1200, height: 630, alt: "戦略分析キャンバスの統合マップ" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [imageUrl] },
  };
}

export default function CanvasLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
