import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { stripe } from "./stripe";
import { SUBSCRIPTION_PLANS } from "./products";
import { getDb } from "./db";
import { donations, subscriptions, users } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function getOrCreateStripeCustomer(userId: number, email: string, name: string): Promise<string> {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");

  const userRows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const user = userRows[0];
  if (!user) throw new Error("User not found");

  if (user.stripeCustomerId) return user.stripeCustomerId;

  const customer = await stripe.customers.create({ email, name, metadata: { userId: String(userId) } });
  await db.update(users).set({ stripeCustomerId: customer.id }).where(eq(users.id, userId));
  return customer.id;
}

// ─── Router ───────────────────────────────────────────────────────────────────

export const paymentRouter = router({
  /**
   * Returns the list of subscription plans (no auth required so the pricing
   * page is visible to logged-out visitors).
   */
  getPlans: publicProcedure.query(() => {
    return SUBSCRIPTION_PLANS.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      amountCents: p.amountCents,
      interval: p.interval,
      features: p.features,
      highlighted: p.highlighted ?? false,
      // Only expose whether a price is configured, not the raw ID
      available: Boolean(p.priceId),
    }));
  }),

  /**
   * Creates a Stripe Checkout session for a one-time donation.
   * Amount is specified in USD cents by the caller (min $1).
   */
  createDonationSession: publicProcedure
    .input(
      z.object({
        amountCents: z.number().int().min(100).max(1_000_000),
        origin: z.string().url(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // For authenticated users, create/reuse a Stripe customer for receipt emails
      let customerId: string | undefined;
      if (ctx.user) {
        customerId = await getOrCreateStripeCustomer(
          ctx.user.id,
          ctx.user.email ?? "",
          ctx.user.name ?? "Donor"
        );
      }

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        ...(customerId ? { customer: customerId } : {}),
        customer_creation: customerId ? undefined : "always",
        allow_promotion_codes: true,
        client_reference_id: ctx.user ? String(ctx.user.id) : "guest",
        metadata: {
          user_id: ctx.user ? String(ctx.user.id) : "guest",
          customer_email: ctx.user?.email ?? "",
          customer_name: ctx.user?.name ?? "",
          type: "donation",
        },
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: input.amountCents,
              product_data: {
                name: "Donation to SpeechBuddy",
                description: "Help children find their voice through speech therapy",
                images: [],
              },
            },
          },
        ],
        success_url: `${input.origin}/donate/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${input.origin}/?donate=cancelled`,
      });

      if (!session.url) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "No checkout URL" });
      return { url: session.url };
    }),

  /**
   * Creates a Stripe Checkout session for a recurring subscription.
   */
  createSubscriptionSession: protectedProcedure
    .input(
      z.object({
        planId: z.string(),
        origin: z.string().url(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const plan = SUBSCRIPTION_PLANS.find((p) => p.id === input.planId);
      if (!plan) throw new TRPCError({ code: "NOT_FOUND", message: "Plan not found" });
      if (!plan.priceId) throw new TRPCError({ code: "BAD_REQUEST", message: "Plan not yet configured" });

      const customerId = await getOrCreateStripeCustomer(
        ctx.user.id,
        ctx.user.email ?? "",
        ctx.user.name ?? "Subscriber"
      );

      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        customer: customerId,
        allow_promotion_codes: true,
        client_reference_id: String(ctx.user.id),
        metadata: {
          user_id: String(ctx.user.id),
          customer_email: ctx.user.email ?? "",
          customer_name: ctx.user.name ?? "",
          plan_id: plan.id,
          type: "subscription",
        },
        line_items: [{ price: plan.priceId, quantity: 1 }],
        success_url: `${input.origin}/pricing?subscribed=true&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${input.origin}/pricing?cancelled=true`,
      });

      if (!session.url) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "No checkout URL" });
      return { url: session.url };
    }),

  /**
   * Returns the current user's active subscription (if any).
   */
  getSubscription: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return null;
    const rows = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, ctx.user.id))
      .limit(1);
    return rows[0] ?? null;
  }),

  /**
   * Returns the current user's donation history.
   */
  getDonationHistory: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return [];
    return db
      .select()
      .from(donations)
      .where(eq(donations.userId, ctx.user.id))
      .orderBy(donations.createdAt);
  }),
});
