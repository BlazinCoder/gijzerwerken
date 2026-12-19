import PortfolioView, { portfolioMetadata } from "./view";

export const metadata = portfolioMetadata("nl");

export default function PortfolioPage() {
  return <PortfolioView lang="nl" />;
}
