import Link from "next/link";
import LegalPage, { Bullets, Section } from "@/components/LegalPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Terms of Use - NamBuyer",
  shareTitle: "NamBuyer Terms of Use",
  description: "The rules for buying and selling cars on NamBuyer.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      intro="These terms explain how NamBuyer works and the rules everyone agrees to when they use the website. By creating an account or using NamBuyer, you accept these terms."
    >
      <Section title="1. What NamBuyer is">
        <p>
          NamBuyer is an online marketplace in Namibia where private sellers and businesses list bargain, urgent-sale,
          built-up and accident-damaged cars, and buyers make offers, bid and chat with sellers.
        </p>
        <p className="bg-stone-50 border border-stone-200 rounded-lg p-4">
          <strong>NamBuyer does not own, buy, sell, inspect or guarantee any car listed on the website.</strong> Every sale
          is an agreement directly between the buyer and the seller. NamBuyer is not a party to that agreement and does not
          handle the money for the car.
        </p>
      </Section>

      <Section title="2. Your account">
        <Bullets
          items={[
            "You must be at least 18 years old and give true details.",
            "Keep your password private. You are responsible for what happens on your account.",
            "Do not run several accounts to mislead other users (for example, fake bidders).",
            "Before you make or accept an offer, you must upload a photo of your Namibian ID or passport and a selfie. Only NamBuyer staff see them.",
          ]}
        />
      </Section>

      <Section title="3. Rules for sellers">
        <Bullets
          items={[
            "You may only list a car that you own or that you are legally allowed to sell.",
            "Describe the car honestly, including all damage, rebuild history, known faults and whether it is drivable.",
            "Photos must be of the actual car being sold.",
            "When you list, upload a clear photo of the registration certificate and a photo of the licence disc or VIN on the car. Only NamBuyer staff see them, never buyers.",
            "Do not list stolen cars, cars with false papers or tampered VIN or engine numbers, or cars under finance that you are not allowed to sell.",
            "When you accept an offer, you are expected to go ahead with the sale in good faith.",
          ]}
        />
        <p>
          Our team checks every listing before it goes live. We may refuse or remove any listing, and suspend any account,
          if we believe these terms were broken. A check by NamBuyer is not a guarantee of the car or the seller.
        </p>
      </Section>

      <Section title="4. Rules for buyers">
        <Bullets
          items={[
            "Only make offers or bids you intend to honour.",
            "Before paying, view the car, check that the registration papers match the seller and the car, and have it checked by a mechanic if you are unsure.",
            "Damaged and built-up cars may need repairs, a police clearance and a roadworthy certificate before they can be registered or driven on public roads. It is your responsibility to check this before you buy.",
            "Car parts are arranged directly between buyer and seller by WhatsApp or phone. Check that the part fits your car, and pay only when you collect it. Sellers may only list parts they own, and cars they are allowed to strip.",
          ]}
        />
        <p>
          Read our{" "}
          <Link href="/safety" className="text-brand-600 underline">
            safety tips
          </Link>{" "}
          before you meet a seller.
        </p>
      </Section>

      <Section title="5. Badges">
        <p>
          &quot;Papers checked&quot; means NamBuyer staff looked at the registration papers the seller uploaded and they
          appeared to match the listing. &quot;Verified seller&quot; means we checked the seller&apos;s ID and phone number.
          These badges help, but they are not a guarantee. We cannot detect every forged document, and buyers must still
          check the original papers in person.
        </p>
      </Section>

      <Section title="6. Fees and promotions">
        <p>
          Listing a car is free. Sellers may pay for optional promotions such as Featured, Urgent sale or Bump to top. The
          price and what you get are shown before you pay. A promotion starts once we confirm your payment. Payments are not
          refundable once the promotion is live. If we remove a listing for breaking these terms, no refund is due.
        </p>
      </Section>

      <Section title="7. Messages and conduct">
        <p>
          Use NamBuyer messages to arrange viewings and sales. Do not send spam, threats, abuse or scam requests. Our team
          may read messages that are reported to us, or when needed to investigate fraud.
        </p>
      </Section>

      <Section title="8. Liability">
        <p>
          NamBuyer is provided &quot;as is&quot;. As far as Namibian law allows, NamBuyer is not responsible for the
          condition, legality, roadworthiness or value of any car, for what a buyer or seller says or does, or for any loss
          from a deal made through the website. Nothing in these terms takes away rights you have under Namibian law that
          cannot be excluded.
        </p>
      </Section>

      <Section title="9. Changes and law">
        <p>
          We may update these terms. The new date will show at the top, and we will tell users on the website about
          important changes. These terms are governed by the laws of the Republic of Namibia.
        </p>
      </Section>

      <Section title="10. Contact">
        <p>Questions or complaints: info@nambuyer.com or WhatsApp +264 83 673 0154.</p>
      </Section>
    </LegalPage>
  );
}
