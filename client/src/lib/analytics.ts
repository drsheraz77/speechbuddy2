/**
 * Typed Google Analytics 4 event helpers.
 * All calls are no-ops when gtag is not available (e.g. during SSR or ad-block).
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

function gtag(...args: unknown[]) {
  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag(...args);
  }
}

/**
 * Fired when a child completes an exercise.
 * Maps to the GA4 recommended event name `level_end`.
 */
export function trackExerciseComplete(params: {
  starsEarned: number;
  currentStreak: number;
  newMilestone: number | null;
}) {
  gtag("event", "exercise_complete", {
    stars_earned: params.starsEarned,
    current_streak: params.currentStreak,
    milestone_reached: params.newMilestone ?? 0,
  });
}

/**
 * Fired when a streak milestone badge is awarded.
 * Maps to the GA4 recommended event name `unlock_achievement`.
 */
export function trackMilestoneReached(milestone: number) {
  gtag("event", "milestone_reached", {
    milestone_days: milestone,
  });
}

/**
 * Fired when a child successfully purchases a reward shop item.
 * Maps to the GA4 recommended e-commerce event `purchase` (virtual currency).
 */
/** Generic GA4 event helper for ad-hoc events */
export function trackEvent(eventName: string, params?: Record<string, unknown>) {
  gtag("event", eventName, params ?? {});
}

export function trackRewardPurchase(params: {
  itemId: number;
  itemName: string;
  itemType: string;
  starsCost: number;
  newStarBalance: number;
}) {
  gtag("event", "reward_purchase", {
    item_id: params.itemId,
    item_name: params.itemName,
    item_type: params.itemType,
    stars_cost: params.starsCost,
    new_star_balance: params.newStarBalance,
  });
}
