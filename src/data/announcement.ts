import type { Lang } from "@/i18n/config";

/**
 * Het bericht van Gijs op /portfolio (tussen het filmvak en "Nieuwste werk").
 * Wisselen = alleen dit bestand aanpassen, altijd in beide talen (een ontbrekende taal is een buildfout).
 * Vanaf `hideFrom` toont de site het blok niet meer; dat wordt in de browser gecontroleerd
 * (static export), de HTML bevat het blok dus altijd.
 */
type AnnouncementText = { heading: string; paragraphs: readonly string[] };

export const announcement: Record<Lang, AnnouncementText> & { hideFrom: string } = {
  nl: {
    heading: "Bedankt voor alle steun!",
    paragraphs: [
      "Van 4 t/m 7 maart sta ik op Nock Nock Art Fair in Amsterdam. Daar laat ik mijn botanische tuin van dit jaar zien.",
      "Daarnaast heb ik een groot ijzeren lint gemaakt voor KWF Kankerbestrijding. Iedereen kent wel iemand die met kanker te maken heeft gehad. Het lint heeft verschillende kleuren, die samen staan voor alle vormen van kanker. Zowel het lint als de opbrengst doneer ik aan het KWF.",
      "Kom gerust langs voor een praatje, om de stukken van dichtbij te bekijken of om bij te dragen aan het goede doel. Ik zie je graag daar!",
    ],
  },
  en: {
    heading: "Thank you for all your support!",
    paragraphs: [
      "From 4 to 7 March I'll be at Nock Nock Art Fair in Amsterdam, where I'll be showing this year's botanical garden.",
      "I've also made a large iron ribbon for KWF, the Dutch Cancer Society. Everyone knows someone who has been affected by cancer. The ribbon has different colours, which together stand for all forms of cancer. I'm donating both the ribbon and the proceeds to KWF.",
      "Feel free to drop by for a chat, to see the pieces up close or to contribute to the cause. I'd love to see you there!",
    ],
  },
  /** ISO-tijdstip met tijdzone: de dag na de beurs, Nederlandse tijd. */
  hideFrom: "2027-03-08T00:00:00+01:00",
};
