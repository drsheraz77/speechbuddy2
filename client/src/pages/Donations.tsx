import { useLocation } from "wouter";
import { Heart, ArrowLeft, Receipt } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

export default function Donations() {
  const [, setLocation] = useLocation();
  const { user, loading } = useAuth();

  const { data: donations, isLoading } = trpc.payment.getDonationHistory.useQuery(undefined, {
    enabled: !!user,
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Skeleton className="h-10 w-48" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <Heart className="text-pink-500 fill-pink-500" size={48} />
        <h1 className="text-2xl font-bold">Your Donation History</h1>
        <p className="text-muted-foreground">Please log in to view your donation history.</p>
        <Button asChild className="bg-purple-500 hover:bg-purple-600 text-white">
          <a href={getLoginUrl()}>Log In</a>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white dark:from-purple-950/20 dark:to-background">
      <div className="max-w-2xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={() => setLocation("/pricing")}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Heart className="text-pink-500 fill-pink-500" size={22} />
              Donation History
            </h1>
            <p className="text-sm text-muted-foreground">Thank you for your generosity!</p>
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : !donations || donations.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Receipt className="mx-auto mb-3 text-muted-foreground" size={40} />
              <p className="text-lg font-semibold mb-1">No donations yet</p>
              <p className="text-muted-foreground text-sm mb-4">
                Your donation history will appear here after your first contribution.
              </p>
              <Button
                onClick={() => setLocation("/pricing")}
                className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white"
              >
                <Heart className="mr-2 fill-white" size={16} />
                Make a Donation
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {donations.map((d) => (
              <Card key={d.id} className="border-pink-100 dark:border-pink-900/30">
                <CardHeader className="pb-1 pt-4">
                  <CardTitle className="text-base flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Heart className="text-pink-500 fill-pink-500" size={16} />
                      Donation to SpeechBuddy
                    </span>
                    <span className="text-green-600 font-bold">
                      ${(d.amountCents / 100).toFixed(2)}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-4">
                  <p className="text-xs text-muted-foreground">
                    {new Date(d.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </CardContent>
              </Card>
            ))}

            {/* Total */}
            <div className="mt-4 p-4 bg-pink-50 dark:bg-pink-950/20 rounded-xl flex justify-between items-center">
              <span className="font-semibold text-sm">Total donated</span>
              <span className="font-bold text-pink-600">
                ${(donations.reduce((sum, d) => sum + d.amountCents, 0) / 100).toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
