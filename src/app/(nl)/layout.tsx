import RootDocument, { rootMetadata, rootViewport } from "@/components/layout/RootDocument";

// Root layout van de Nederlandse site (routegroep "(nl)", adressen zonder voorvoegsel).
// Fonts, metadata, navbar en footer staan in RootDocument, gedeeld met app/en/layout.tsx.
export const viewport = rootViewport;
export const metadata = rootMetadata("nl");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <RootDocument lang="nl">{children}</RootDocument>;
}
