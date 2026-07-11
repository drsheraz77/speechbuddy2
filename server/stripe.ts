import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;

if (!key) {
  console.warn("[Stripe] STRIPE_SECRET_KEY is not set — payment features will be unavailable.");
}

// Export a lazily-checked stripe instance; procedures that use it will throw
// a user-friendly error at call time if the key is missing.
export const stripe = key
  ? new Stripe(key, { apiVersion: "2026-06-24.dahlia" })
  : (new Proxy({}, {
      get: () => () => { throw new Error("Stripe is not configured. Please add STRIPE_SECRET_KEY."); },
    }) as unknown as Stripe);
