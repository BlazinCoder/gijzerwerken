import OverView, { overMetadata } from "@/app/(nl)/over/view";

export const metadata = overMetadata("en");

export default function OverPage() {
  return <OverView lang="en" />;
}
