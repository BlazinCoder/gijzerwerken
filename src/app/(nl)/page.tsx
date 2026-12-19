import HomeView, { homeMetadata } from "./home-view";

export const metadata = homeMetadata("nl");

export default function Home() {
  return <HomeView lang="nl" />;
}
