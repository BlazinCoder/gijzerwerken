import ProcesView, { procesMetadata } from "@/app/(nl)/proces/view";

export const metadata = procesMetadata("en");

export default function ProcesPage() {
  return <ProcesView lang="en" />;
}
