import ProcesView, { procesMetadata } from "./view";

export const metadata = procesMetadata("nl");

export default function ProcesPage() {
  return <ProcesView lang="nl" />;
}
