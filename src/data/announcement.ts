import type { Lang } from "@/i18n/config";

/**
 * Het bericht van Gijs op /portfolio (tussen het filmvak en "Nieuwste werk").
 * Wisselen = alleen dit bestand aanpassen, altijd in beide talen (een ontbrekende taal is een buildfout).
 * Vanaf `hideFrom` toont de site het blok niet meer; dat wordt in de browser gecontroleerd
 * (static export), de HTML bevat het blok dus altijd.
 */
type AnnouncementText = { heading: string; text: string };

export const announcement: Record<Lang, AnnouncementText> & { hideFrom: string } = {
  nl: {
    heading: "Bedankt allemaal voor de steun!",
    text: "Van 4 t/m 7 maart sta ik op Nock Nock Art Fair in Amsterdam. Ik neem een selectie van mijn metalen sculpturen mee en veil daar een ijzeren lint voor KWF Kankerbestrijding. Ik zie je graag daar!",
  },
  en: {
    heading: "Thank you all for your support!",
    text: "From 4 to 7 March I will be at Nock Nock Art Fair in Amsterdam. I am bringing a selection of my metal sculptures and will auction an iron ribbon there for KWF Dutch Cancer Society. I would love to see you there!",
  },
  /** ISO-tijdstip met tijdzone: de dag na de beurs, Nederlandse tijd. */
  hideFrom: "2027-03-08T00:00:00+01:00",
};
