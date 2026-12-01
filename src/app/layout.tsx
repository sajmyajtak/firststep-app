import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import localFont from "next/font/local";
import { Toaster } from "sonner";
import { themeScript } from "@/components/layout/theme-toggle";
import "./globals.css";

// DM Sans, SIL Open Font License (src/app/fonts/OFL-DMSans.txt)
const dmSans = localFont({
  src: [
    { path: "./fonts/DMSans-Regular.ttf", weight: "400" },
    { path: "./fonts/DMSans-Medium.ttf", weight: "500" },
    { path: "./fonts/DMSans-Bold.ttf", weight: "700" },
  ],
  variable: "--font-dm",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "FirstStep — sbírej odměny za první kroky",
    template: "%s · FirstStep",
  },
  description:
    "Založ si účet v bance, změň tarif nebo dodavatele energie a dostaň za to skutečné peníze. Všechny odměny přehledně na jednom místě.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0f2f2a" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1516" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="cs" suppressHydrationWarning className={`${dmSans.variable} ${GeistMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh font-sans">
        {children}
        <Toaster position="bottom-center" richColors closeButton offset={88} mobileOffset={88} />
      </body>
    </html>
  );
}
