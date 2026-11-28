import Link from "next/link";
import LegalPage, { Bullets, Section } from "@/components/LegalPage";
import SafetyTips from "@/components/SafetyTips";

export const metadata = {
  title: "Safety Tips - NamBuyer",
  description: "How to buy and sell bargain and damaged cars safely in Namibia.",
};

export default function SafetyPage() {
  return (
    <LegalPage
      title="Buying and selling safely"
      intro="Most people on NamBuyer are honest. These steps protect you from the few who are not."
    >
      <SafetyTips />

      <Section title="Warning signs of a scam">
        <Bullets
          items={[
            "The seller asks for a deposit before you have seen the car.",
            "The price is far below every similar car and the seller is in a hurry.",
            "The seller is \"out of town\" and wants to deliver the car after you pay.",
            "The name on the registration papers does not match the seller's ID.",
            "The seller wants to move the chat off NamBuyer straight away.",
          ]}
        />
      </Section>

      <Section title="Tips for sellers">
        <Bullets
          items={[
            "Only hand over the car and papers once the money is in your account. Check your bank app, not a screenshot.",
            "Be honest about damage and known problems. It saves wasted viewings and protects you later.",
            "Sign a simple sale agreement with the buyer's name, ID number, the price, the date and the car's VIN.",
            "Complete the change of ownership with the buyer at NaTIS so you are no longer responsible for the car.",
          ]}
        />
      </Section>

      <Section title="Something wrong?">
        <p>
          Use the <strong>Report this listing</strong> button on any car page, or contact us at info@nambuyer.com. If you
          have lost money, report it to the Namibian Police as well.
        </p>
        <p>
          Read our{" "}
          <Link href="/terms" className="text-brand-600 underline">
            Terms of Use
          </Link>{" "}
          for how NamBuyer works.
        </p>
      </Section>
    </LegalPage>
  );
}
