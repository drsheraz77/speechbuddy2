import type { Express, Request, Response } from "express";
import express from "express";
import { stripe } from "./stripe";
import { getDb } from "./db";
import { donations, subscriptions } from "../drizzle/schema";
import { eq } from "drizzle-orm";

export function registerStripeWebhook(app: Express) {
  // MUST use raw body BEFORE express.json() for signature verification
  app.post(
    "/api/stripe/webhook",
    express.raw({ type: "application/json" }),
    async (req: Request, res: Response) => {
      const sig = req.headers["stripe-signature"] as string | undefined;
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

      let event;
      try {
        if (webhookSecret && sig) {
          event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
        } else {
          // No secret configured — parse body directly (dev / test only)
          event = JSON.parse(req.body.toString());
        }
      } catch (err) {
        console.error("[Webhook] Signature verification failed:", err);
        return res.status(400).send("Webhook signature verification failed");
      }

      // ⚠️ Test events must return verified: true
      if (event.id?.startsWith("evt_test_")) {
        console.log("[Webhook] Test event detected, returning verification response");
        return res.json({ verified: true });
      }

      console.log(`[Webhook] Received event: ${event.type} (${event.id}) at ${new Date().toISOString()}`);

      try {
        switch (event.type) {
          case "checkout.session.completed": {
            const session = event.data.object as {
              id: string;
              metadata?: Record<string, string>;
              payment_intent?: string;
              subscription?: string;
              amount_total?: number;
              currency?: string;
              customer_email?: string;
            };
            const userId = session.metadata?.user_id ? parseInt(session.metadata.user_id) : null;
            const type = session.metadata?.type;

            if (type === "donation" && session.payment_intent) {
              const db = await getDb();
              if (db) {
                await db
                  .insert(donations)
                  .ignore()
                  .values({
                    userId: userId ?? undefined,
                    stripePaymentIntentId: session.payment_intent as string,
                    amountCents: session.amount_total ?? 0,
                    currency: session.currency ?? "usd",
                    donorEmail: session.customer_email ?? session.metadata?.customer_email ?? undefined,
                  });
                console.log(`[Webhook] Donation recorded: ${session.payment_intent}`);
              }
            }

            if (type === "subscription" && session.subscription && userId) {
              // Subscription row will be upserted via customer.subscription.created/updated events
              console.log(`[Webhook] Subscription checkout completed for user ${userId}`);
            }
            break;
          }

          case "customer.subscription.created":
          case "customer.subscription.updated": {
            const sub = event.data.object as {
              id: string;
              status: string;
              items: { data: { price: { id: string } }[] };
              current_period_end: number;
              metadata?: Record<string, string>;
            };
            const userId = sub.metadata?.user_id ? parseInt(sub.metadata.user_id) : null;
            if (!userId) break;

            const priceId = sub.items?.data?.[0]?.price?.id ?? "";
            const periodEnd = sub.current_period_end
              ? new Date(sub.current_period_end * 1000)
              : null;

            const db = await getDb();
            if (db) {
              const existing = await db
                .select()
                .from(subscriptions)
                .where(eq(subscriptions.stripeSubscriptionId, sub.id))
                .limit(1);

              if (existing.length > 0) {
                await db
                  .update(subscriptions)
                  .set({ status: sub.status, stripePriceId: priceId, currentPeriodEnd: periodEnd ?? undefined })
                  .where(eq(subscriptions.stripeSubscriptionId, sub.id));
              } else {
                await db.insert(subscriptions).values({
                  userId,
                  stripeSubscriptionId: sub.id,
                  stripePriceId: priceId,
                  status: sub.status,
                  currentPeriodEnd: periodEnd ?? undefined,
                });
              }
              console.log(`[Webhook] Subscription upserted: ${sub.id} status=${sub.status}`);
            }
            break;
          }

          case "customer.subscription.deleted": {
            const sub = event.data.object as { id: string };
            const db = await getDb();
            if (db) {
              await db
                .update(subscriptions)
                .set({ status: "canceled" })
                .where(eq(subscriptions.stripeSubscriptionId, sub.id));
              console.log(`[Webhook] Subscription cancelled: ${sub.id}`);
            }
            break;
          }

          default:
            console.log(`[Webhook] Unhandled event type: ${event.type}`);
        }
      } catch (err) {
        console.error("[Webhook] Error processing event:", err);
        return res.status(500).json({ error: "Webhook processing failed" });
      }

      res.json({ received: true });
    }
  );
}
