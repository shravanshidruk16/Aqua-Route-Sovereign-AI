import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

function siteBase(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL || process.env.URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  try {
    const url = new URL(configured || "http://localhost:3000");
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Invalid site URL");
    return new URL(url.origin);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: siteBase(),
  title: "AquaRoute Sovereign AI | One Intelligence. Every Model. The Right Execution Path.",
  description:
    "Don't Choose an AI. Let AquaRoute Find Your Best AI. Discover, compare, benchmark, and execute AI workloads across local, private, and cloud models with hardware-aware routing and sustainability metrics.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "AquaRoute Sovereign AI",
    title: "AquaRoute Sovereign AI | AI Routing & Control Platform",
    description: "Explore local, private, and cloud AI workflows with AquaRoute, a DOTFLICK product. Compare models, review privacy preferences, and test routing decisions.",
    url: "/",
    locale: "en_US",
    images: [{
      url: "/og-aquaroute.png",
      width: 1200,
      height: 630,
      alt: "AquaRoute Sovereign AI, AI routing and control platform, a DOTFLICK product",
    }],
  },
  twitter: {
    card: "summary_large_image",
    title: "AquaRoute Sovereign AI | AI Routing & Control Platform",
    description: "Explore local, private, and cloud AI workflows with AquaRoute, a DOTFLICK product.",
    images: ["/og-aquaroute.png"],
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon-192.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "AquaRoute AI",
  },
  applicationName: "AquaRoute Sovereign AI",
  authors: [{ name: "AquaRoute Architecture Team" }],
  keywords: [
    "AI Routing",
    "Sovereign AI",
    "Local LLM",
    "Ollama",
    "Cloud AI",
    "Model Benchmarks",
    "Hardware Compatibility",
    "Green AI",
    "Carbon Emissions",
    "Water Footprint",
  ],
};

export const viewport: Viewport = {
  themeColor: "#0D9488",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <link rel="apple-touch-icon" href="/icons/icon-192.svg" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body className="min-h-full flex flex-col bg-[#F8F9FB] text-[#111318]">
        {children}
      </body>
    </html>
  );
}
