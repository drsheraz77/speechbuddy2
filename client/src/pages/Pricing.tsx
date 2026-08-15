import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Check, Heart, Loader2, Star, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DonationModal } from "@/components/DonationModal";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

export default function Pricing() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const [donationOpen, setDonationOpen] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const { data: plans = [] } = trpc.payment.getPlans.useQuery();
  const { data: currentSub } = trpc.payment.getSubscription.useQuery(undefined, {
    enabled: !!user,
  });

  const createSubscriptionSession = trpc.payment.createSubscriptionSession.useMutation({
    onSuccess: ({ url }) => {
      toast.info("Redirecting to secure checkout…");
      window.open(url, "_blank");
      setLoadingPlan(null);
    },
    onError: (err) => {
      toast.error(err.message ?? "Failed to start checkout");
      setLoadingPlan(null);
    },
  });

  function handleSubscribe(planId: string) {
    if (!user) {
      setLocation(getLoginUrl());
      return;
    }
    setLoadingPlan(planId);
    createSubscriptionSession.mutate({ planId, origin: window.location.origin });
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white dark:from-purple-950/20 dark:to-background">
      {/* Header */}
      <div className="max-w-4xl mx-auto px-4 pt-16 pb-10 text-center">
        <Badge className="mb-4 bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 border-0">
          Support SpeechBuddy
        </Badge>
        <h1 className="text-4xl font-bold tracking-tight mb-4">
          Help Children Find Their Voice
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          SpeechBuddy is free for every child. Your support keeps it that way and funds new
          exercises, features, and accessibility improvements.
        </p>
      </div>

      {/* Subscription Plans */}
      {plans.length > 0 && (
        <div className="max-w-4xl mx-auto px-4 pb-16">
          <h2 className="text-2xl font-semibold text-center mb-8">Monthly Support Plans</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {plans.map((plan) => {
              const isCurrentPlan = currentSub?.stripePriceId === plan.id && currentSub?.status === "active";
              const isLoading = loadingPlan === plan.id;

              return (
                <Card
                  key={plan.id}
                  className={[
                    "relative transition-all",
                    plan.highlighted
                      ? "border-purple-500 shadow-lg shadow-purple-100 dark:shadow-purple-900/20"
                      : "border-border",
                  ].join(" ")}
                >
                  {plan.highlighted && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="bg-purple-500 text-white border-0 px-3">
                        <Zap size={12} className="mr-1" /> Most Popular
                      </Badge>
                    </div>
                  )}
                  <CardHeader className="pb-4">
                    <CardTitle className="text-xl">{plan.name}</CardTitle>
                    <CardDescription>{plan.description}</CardDescription>
                    <div className="mt-2">
                      <span className="text-3xl font-bold">${(plan.amountCents / 100).toFixed(0)}</span>
                      <span className="text-muted-foreground">/{plan.interval}</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <ul className="space-y-2">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-center gap-2 text-sm">
                          <Check size={16} className="text-green-500 shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                    {isCurrentPlan ? (
                      <Button disabled className="w-full" variant="outline">
                        <Check size={16} className="mr-2" /> Current Plan
                      </Button>
                    ) : (
                      <Button
                        onClick={() => handleSubscribe(plan.id)}
                        disabled={isLoading || !plan.available}
                        className={[
                          "w-full",
                          plan.highlighted
                            ? "bg-purple-500 hover:bg-purple-600 text-white"
                            : "",
                        ].join(" ")}
                      >
                        {isLoading ? (
                          <><Loader2 size={16} className="mr-2 animate-spin" /> Processing…</>
                        ) : !plan.available ? (
                          "Coming Soon"
                        ) : (
                          `Support as ${plan.name}`
                        )}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* One-time Donation Section */}
      <div className="max-w-2xl mx-auto px-4 pb-20">
        <Card className="border-pink-200 dark:border-pink-900/40 bg-gradient-to-br from-pink-50 to-purple-50 dark:from-pink-950/20 dark:to-purple-950/20">
          <CardHeader className="text-center pb-2">
            <div className="flex justify-center mb-2">
              <Heart className="text-pink-500 fill-pink-500" size={36} />
            </div>
            <CardTitle className="text-2xl">Make a One-Time Donation</CardTitle>
            <CardDescription className="text-base">
              Every dollar directly supports free speech therapy for children who need it most.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4 pt-2">
            <div className="flex gap-3 flex-wrap justify-center">
              {[5, 10, 25, 50].map((amt) => (
                <div key={amt} className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Star size={12} className="text-yellow-400 fill-yellow-400" />
                  ${amt}
                </div>
              ))}
              <span className="text-sm text-muted-foreground">or custom amount</span>
            </div>
            <Button
              onClick={() => setDonationOpen(true)}
              className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white font-semibold px-8 py-5"
            >
              <Heart className="mr-2 fill-white" size={16} />
              Donate Now
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              Secure payment via Stripe · No recurring charges
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Footer links */}
      <div className="flex flex-col items-center gap-2 pb-10">
        {user && (
          <button
            onClick={() => setLocation("/donations")}
            className="text-sm text-pink-500 hover:text-pink-600 transition-colors font-medium"
          >
            View my donation history →
          </button>
        )}
        <button
          onClick={() => setLocation("/")}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Back to home
        </button>
        <button
          onClick={() => setLocation("/privacy")}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Privacy Policy
        </button>
      </div>

      <DonationModal open={donationOpen} onOpenChange={setDonationOpen} />
    </div>
  );
}
