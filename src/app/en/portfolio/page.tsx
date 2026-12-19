import PortfolioView, { portfolioMetadata } from "@/app/(nl)/portfolio/view";

export const metadata = portfolioMetadata("en");

export default function PortfolioPage() {
  return <PortfolioView lang="en" />;
}
