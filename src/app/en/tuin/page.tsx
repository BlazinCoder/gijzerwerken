import TuinView, { tuinMetadata } from "@/app/(nl)/tuin/view";

export const metadata = tuinMetadata("en");

export default function TuinPage() {
  return <TuinView lang="en" />;
}
