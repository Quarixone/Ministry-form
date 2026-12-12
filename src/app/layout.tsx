import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import Script from "next/script";
import { AppToaster } from "@/components/app-toaster";
import { LANG_BOOT_SCRIPT, LangSync } from "@/lib/i18n";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SmoothScroll } from "@/components/smooth-scroll";
import { Watermark } from "@/components/watermark";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist", subsets: ["latin"] });
const arabic = IBM_Plex_Sans_Arabic({ variable: "--font-arabic", subsets: ["arabic"], weight: ["400", "500", "600", "700"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Official mission planner", template: "%s · Mission planner" },
  description: "Schedule field visits and record the details of each mission.",
};

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${arabic.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-50">
        {/* Applies a saved Arabic choice before the page appears, so the layout doesn't flip after loading. */}
        <Script id="lang-boot" strategy="beforeInteractive">{LANG_BOOT_SCRIPT}</Script>
        <LangSync />
        <SmoothScroll>
          <TooltipProvider>{children}</TooltipProvider>
        </SmoothScroll>
        <Watermark />
        <AppToaster />
      </body>
    </html>
  );
}
