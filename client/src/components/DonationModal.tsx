import { useState } from "react";
import { toast } from "sonner";
import { Heart, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";

const PRESETS = [5, 10, 25, 50] as const;

interface DonationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DonationModal({ open, onOpenChange }: DonationModalProps) {
  const [selected, setSelected] = useState<number | null>(10);
  const [custom, setCustom] = useState("");

  const createSession = trpc.payment.createDonationSession.useMutation({
    onSuccess: ({ url }) => {
      toast.info("Redirecting to secure checkout…");
      window.open(url, "_blank");
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(err.message ?? "Failed to start checkout");
    },
  });

  const amountCents = (() => {
    if (custom) {
      const parsed = parseFloat(custom);
      return isNaN(parsed) ? null : Math.round(parsed * 100);
    }
    return selected ? selected * 100 : null;
  })();

  const displayAmount = amountCents ? `$${(amountCents / 100).toFixed(2)}` : null;

  function handleDonate() {
    if (!amountCents || amountCents < 100) {
      toast.error("Minimum donation is $1.00");
      return;
    }
    createSession.mutate({
      amountCents,
      origin: window.location.origin,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Heart className="text-pink-500 fill-pink-500" size={22} />
            Support SpeechBuddy
          </DialogTitle>
          <DialogDescription>
            Your donation helps children access speech therapy exercises for free.
          </DialogDescription>
        </DialogHeader>

        {/* Preset amounts */}
        <div className="grid grid-cols-4 gap-2 mt-2">
          {PRESETS.map((amount) => (
            <button
              key={amount}
              onClick={() => { setSelected(amount); setCustom(""); }}
              className={[
                "rounded-xl py-3 text-sm font-semibold border-2 transition-all active:scale-95",
                selected === amount && !custom
                  ? "border-purple-500 bg-purple-500 text-white shadow-md"
                  : "border-border bg-background text-foreground hover:border-purple-400",
              ].join(" ")}
            >
              ${amount}
            </button>
          ))}
        </div>

        {/* Custom amount */}
        <div className="relative mt-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">$</span>
          <Input
            type="number"
            min="1"
            step="1"
            placeholder="Custom amount"
            value={custom}
            onChange={(e) => { setCustom(e.target.value); setSelected(null); }}
            className="pl-7"
          />
        </div>

        {/* Impact message */}
        {amountCents && amountCents >= 100 && (
          <p className="text-sm text-muted-foreground text-center">
            {amountCents >= 5000
              ? "🌟 Amazing! Your generosity makes a huge difference."
              : amountCents >= 2500
              ? "💜 Thank you! You're helping many children."
              : amountCents >= 1000
              ? "🎉 Great! Every dollar counts."
              : "❤️ Thank you for your support!"}
          </p>
        )}

        <Button
          onClick={handleDonate}
          disabled={!amountCents || amountCents < 100 || createSession.isPending}
          className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-5"
        >
          {createSession.isPending ? (
            <><Loader2 className="mr-2 animate-spin" size={16} /> Processing…</>
          ) : (
            <><Heart className="mr-2 fill-white" size={16} /> Donate {displayAmount ?? ""}</>
          )}
        </Button>

        <p className="text-xs text-center text-muted-foreground">
          Secure payment via Stripe · No account required
        </p>
      </DialogContent>
    </Dialog>
  );
}
