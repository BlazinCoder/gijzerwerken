import HomeView, { homeMetadata } from "@/app/(nl)/home-view";

export const metadata = homeMetadata("en");

export default function Home() {
  return <HomeView lang="en" />;
}
