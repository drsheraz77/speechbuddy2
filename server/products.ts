/**
 * Centralised product / price catalogue.
 *
 * Donation amounts are one-time Stripe Checkout sessions created on the fly
 * using price_data (no pre-created Stripe Price objects needed).
 *
 * Subscription plans reference Stripe Price IDs that must exist in your
 * Stripe Dashboard. Set the env vars below or hard-code the IDs after
 * creating the products in Stripe.
 */

export const DONATION_PRESETS = [5, 10, 25, 50] as const; // USD

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  priceId: string;       // Stripe Price ID  (price_xxx)
  amountCents: number;   // for display only
  interval: "month" | "year";
  features: string[];
  highlighted?: boolean;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "supporter_monthly",
    name: "Supporter",
    description: "Help a child find their voice every month",
    priceId: process.env.STRIPE_PRICE_SUPPORTER_MONTHLY ?? "",
    amountCents: 999,
    interval: "month",
    features: [
      "Support ongoing development",
      "Early access to new exercises",
      "Supporter badge on profile",
    ],
  },
  {
    id: "champion_monthly",
    name: "Champion",
    description: "Become a champion for speech therapy access",
    priceId: process.env.STRIPE_PRICE_CHAMPION_MONTHLY ?? "",
    amountCents: 2499,
    interval: "month",
    highlighted: true,
    features: [
      "Everything in Supporter",
      "Priority feature requests",
      "Champion badge on profile",
      "Monthly impact report",
    ],
  },
];
