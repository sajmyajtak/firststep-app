import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FirstStep — odměny za první kroky",
    short_name: "FirstStep",
    description: "Sbírej skutečné peníze za nový účet, levnější tarif nebo lepší pojištění.",
    start_url: "/prehled",
    display: "standalone",
    background_color: "#0f2f2a",
    theme_color: "#0f2f2a",
    lang: "cs",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
