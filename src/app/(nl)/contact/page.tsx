import ContactView, { contactMetadata } from "./view";

export const metadata = contactMetadata("nl");

export default function ContactPage() {
  return <ContactView lang="nl" />;
}
