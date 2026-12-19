import ContactView, { contactMetadata } from "@/app/(nl)/contact/view";

export const metadata = contactMetadata("en");

export default function ContactPage() {
  return <ContactView lang="en" />;
}
