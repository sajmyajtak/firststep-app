import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { Toaster } from "sonner";
import { themeScript } from "@/components/layout/theme-toggle";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "FirstStep — přímá podpora pro tvůrce",
    template: "%s · FirstStep",
  },
  description:
    "FirstStep propojuje tvůrce s jejich nejvěrnějšími fanoušky. Měsíční členství, exkluzivní obsah a komunita bez algoritmů.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafc" },
    { media: "(prefers-color-scheme: dark)", color: "#131218" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="cs" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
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
