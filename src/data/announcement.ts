/**
 * Het bericht van Gijs op /portfolio (tussen het filmvak en "Nieuwste werk").
 * Wisselen = alleen dit bestand aanpassen. Vanaf `hideFrom` toont de site het blok niet meer;
 * dat wordt in de browser gecontroleerd (static export), de HTML bevat het blok dus altijd.
 */
export const announcement = {
  heading: "Bedankt allemaal voor de steun!",
  text: "Van 4 t/m 7 maart sta ik op Nock Nock Art Fair in Amsterdam. Ik neem een selectie van mijn metalen sculpturen mee en veil daar een ijzeren lint voor KWF Kankerbestrijding. Ik zie je graag daar!",
  /** ISO-tijdstip met tijdzone: de dag na de beurs, Nederlandse tijd. */
  hideFrom: "2027-03-08T00:00:00+01:00",
} as const;
