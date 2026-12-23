"use client";

import { useEffect, useState } from "react";

/**
 * Jaartal in de footer. De HTML bevat het jaar van de build (geen hydration-fout); in de browser
 * wordt het zo nodig bijgewerkt, zodat het na oud en nieuw klopt zonder nieuwe deploy.
 */
export default function CopyrightYear({ buildYear }: { buildYear: number }) {
  const [year, setYear] = useState(buildYear);
  useEffect(() => setYear(new Date().getFullYear()), []);
  return <>{year}</>;
}
