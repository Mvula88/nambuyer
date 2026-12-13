import LegalPage, { Bullets, Section } from "@/components/LegalPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Privacy Policy - NamBuyer",
  shareTitle: "NamBuyer Privacy Policy",
  description: "What personal information NamBuyer collects and how we protect it.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="This policy explains what personal information NamBuyer collects, why, who can see it and how long we keep it."
    >
      <Section title="What we collect">
        <Bullets
          items={[
            <><strong>Account details:</strong> your name, email address, town and (for sellers) phone number.</>,
            <><strong>Listings:</strong> the car details, photos, price and location you add.</>,
            <><strong>Offers, bids and messages</strong> you send on NamBuyer.</>,
            <>
              <strong>Ownership and identity documents:</strong> the registration papers and the photo of the licence disc
              or VIN you upload for a listing, and your ID and a selfie, which we ask for before you make or accept an offer.
            </>,
            <>
              <strong>Payments for promotions:</strong> the payment reference and amount. We never see your card or bank
              login details.
            </>,
            <>
              <strong>Usage information:</strong> how you found NamBuyer (for example a Facebook ad), pages visited and
              basic device information, collected with cookies, Google Analytics and the Meta Pixel (which tells
              Meta whether a visit from a Facebook ad led to a sign-up or a listing, so we can measure our ads).
            </>,
          ]}
        />
      </Section>

      <Section title="Who can see what">
        <Bullets
          items={[
            "Everyone: your name as you entered it, your town, your listings and their photos, and badges such as Verified seller.",
            "Everyone, if you list car parts: the phone number you give on that parts listing, so buyers can WhatsApp or call you. It is removed from view when the listing closes.",
            "The other person in a chat: the messages you send them.",
            "Only you and NamBuyer staff: your email address, the phone number on your account, registration papers, licence disc or VIN photos, ID documents and selfies. Documents are kept in private storage and are never shown to other members.",
          ]}
        />
        <p>We do not sell your personal information.</p>
      </Section>

      <Section title="Why we use it">
        <Bullets
          items={[
            "To run your account, show your listings and deliver your messages.",
            "To check that sellers own the cars they list, that buyers and sellers are who they say they are, and to prevent fraud.",
            "To send you notifications about offers, messages, saved-search matches and your listings. You can turn emails off under My account.",
            "To understand which advertising works and to improve NamBuyer.",
            "To meet legal obligations, for example if the police ask for information about fraud.",
          ]}
        />
      </Section>

      <Section title="Service providers">
        <p>
          We use trusted providers to run NamBuyer: Supabase (database, file storage and login), an email delivery service
          for notifications, our website host, Google Analytics and Meta (Facebook ads). They only process data to provide their service to us.
          Some of them store data outside Namibia.
        </p>
      </Section>

      <Section title="How long we keep it">
        <Bullets
          items={[
            "Registration papers and licence disc or VIN photos: until the listing is sold or removed and any dispute is closed, and no longer than 12 months after that.",
            "ID documents and selfies: while your account is open, and no longer than 12 months after it is closed or after your last offer, whichever is later.",
            "Account, listing and message data: while your account is open. You can ask us to delete your account at any time.",
            "Payment records: as long as the law requires for tax and accounting.",
          ]}
        />
      </Section>

      <Section title="Your choices">
        <p>
          You can view and update your details under My account. To get a copy of your information, correct it, or delete
          your account and documents, email info@nambuyer.com. We will reply within 30 days.
        </p>
      </Section>

      <Section title="Security">
        <p>
          Only the owner and NamBuyer staff can open private documents, and connections to NamBuyer are encrypted. No system
          is perfectly secure, so please use a strong password and never share it.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          NamBuyer (Digital Wave Technologies cc t/a NamBuyer), operating online across Namibia · info@nambuyer.com ·
          +264 83 673 0154
        </p>
      </Section>
    </LegalPage>
  );
}
