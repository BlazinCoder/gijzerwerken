import TuinView, { tuinMetadata } from "@/app/(nl)/tuin/view";

export const metadata = tuinMetadata("nl");

export default function TuinPage() {
  return <TuinView lang="nl" />;
}
