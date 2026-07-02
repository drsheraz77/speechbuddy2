import { useEffect } from "react";
import { useLocation } from "wouter";
import { Heart, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DonationSuccess() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Confetti-style scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-purple-50 to-white dark:from-purple-950/20 dark:to-background px-4 text-center">
      <div className="mb-6 flex gap-3 text-5xl animate-bounce">
        <PartyPopper className="text-yellow-400" size={56} />
        <Heart className="text-pink-500 fill-pink-500" size={56} />
      </div>
      <h1 className="text-4xl font-bold mb-3">Thank You!</h1>
      <p className="text-lg text-muted-foreground max-w-md mb-8">
        Your donation is making a real difference. You're helping children access speech therapy
        exercises that can change their lives. 💜
      </p>
      <div className="flex gap-3 flex-wrap justify-center">
        <Button
          onClick={() => setLocation("/")}
          className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
        >
          Back to Home
        </Button>
        <Button variant="outline" onClick={() => setLocation("/pricing")}>
          Donate Again
        </Button>
      </div>
    </div>
  );
}
