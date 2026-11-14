import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import ParentDashboard from "@/pages/ParentDashboard";
import Progress from "@/pages/Progress";
import VoiceExercise from "@/pages/VoiceExercise";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Pricing from "./pages/Pricing";
import DonationSuccess from "./pages/DonationSuccess";
import Donations from "./pages/Donations";
import Exercises from "./pages/Exercises";
import VideoModeling from "./pages/VideoModeling";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import DeleteAccount from "./pages/DeleteAccount";
import Lessons from "./pages/Lessons";
import ProgressDashboard from "./pages/ProgressDashboard";
import ParentPracticeSetup from "./pages/ParentPracticeSetup";
import TargetPractice from "./pages/TargetPractice";
import LocalPracticeProgress from "./pages/LocalPracticeProgress";
import WhenToSeekHelp from "./pages/WhenToSeekHelp";
import StoryMode from "./pages/StoryMode";
import DailyPractice from "./pages/DailyPractice";
import WordPaths from "./pages/WordPaths";
import AboutUs from "./pages/AboutUs";
import AiDisclaimer from "./pages/AiDisclaimer";
import ContactUs from "./pages/ContactUs";
import Achievements from "./pages/Achievements";
import CommunicationSupports from "./pages/CommunicationSupports";
import TargetSoundPath from "./pages/TargetSoundPath";
import { applyAccessibilityPreferences } from "@/lib/localPractice";
import { useAuth } from "@/_core/hooks/useAuth";
import StartupState from "@/components/StartupState";
import { useEffect, useState } from "react";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/progress" component={Progress} />
      <Route path="/dashboard" component={ProgressDashboard} />
      <Route path="/voice" component={VoiceExercise} />
      <Route path="/practice" component={TargetPractice} />
      <Route path="/parent-practice" component={ParentPracticeSetup} />
      <Route path="/practice-progress" component={LocalPracticeProgress} />
      <Route path="/when-to-seek-help" component={WhenToSeekHelp} />
      <Route path="/about" component={AboutUs} />
      <Route path="/ai-disclaimer" component={AiDisclaimer} />
      <Route path="/contact" component={ContactUs} />
      <Route path="/achievements" component={Achievements} />
      <Route path="/communication-supports" component={CommunicationSupports} />
      <Route path="/target-sound-path" component={TargetSoundPath} />
      <Route path="/parent" component={LocalPracticeProgress} />
      <Route path="/pricing" component={Pricing} />
      <Route path="/donate/success" component={DonationSuccess} />
      <Route path="/donations" component={Donations} />
      <Route path="/exercises" component={Exercises} />
      <Route path="/lessons" component={Lessons} />
      <Route path="/stories" component={StoryMode} />
      <Route path="/daily-practice" component={DailyPractice} />
      <Route path="/word-paths" component={WordPaths} />
      <Route path="/video-modeling" component={VideoModeling} />
      <Route path="/privacy" component={PrivacyPolicy} />
      <Route path="/delete-account" component={DeleteAccount} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const { loading: authLoading } = useAuth();
  const [startupStalled, setStartupStalled] = useState(false);

  useEffect(() => {
    if (!authLoading) {
      setStartupStalled(false);
      return;
    }
    const timeout = window.setTimeout(() => setStartupStalled(true), 8_000);
    return () => window.clearTimeout(timeout);
  }, [authLoading]);

  useEffect(() => {
    applyAccessibilityPreferences();
    const sync = (event: StorageEvent) => { if (event.key === "speechbuddy_local_practice_v1") applyAccessibilityPreferences(); };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  if (authLoading) return <StartupState stalled={startupStalled} />;

  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
