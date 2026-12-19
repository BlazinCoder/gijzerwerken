import RootDocument, { rootMetadata, rootViewport } from "@/components/layout/RootDocument";

// Root layout van de Engelse site (adressen onder /en). De pagina's in deze map zijn dunne
// omhulsels om de view-bestanden in app/(nl)/…; alle tekst komt uit i18n/en.ts en data/portfolio.ts.
export const viewport = rootViewport;
export const metadata = rootMetadata("en");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <RootDocument lang="en">{children}</RootDocument>;
}
