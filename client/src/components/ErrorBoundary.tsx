import { cn } from "@/lib/utils";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 p-6" role="alert" aria-live="assertive">
          <div className="flex w-full max-w-md flex-col items-center rounded-3xl border border-purple-100 bg-white p-8 text-center shadow-sm">
            <AlertTriangle
              size={48}
              className="mb-5 shrink-0 text-amber-500"
              aria-hidden="true"
            />

            <h1 className="text-2xl font-black text-gray-900">Let’s get back to SpeechBuddy</h1>
            <p className="mt-3 text-sm leading-6 text-gray-600">Something on this page did not load. You can safely try again, or return home and choose another activity.</p>
            <p className="mt-3 rounded-2xl bg-purple-50 px-4 py-3 text-xs font-semibold leading-5 text-purple-900">Local practice recordings and parent notes stay in this browser unless a parent has chosen an optional one-time comparison.</p>

            <div className="mt-6 grid w-full gap-3 sm:grid-cols-2">
              <button
                onClick={() => window.location.reload()}
                className={cn(
                  "flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-3",
                  "bg-purple-600 font-black text-white hover:bg-purple-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700"
                )}
              >
              <RotateCcw size={16} />
                Try again
              </button>
              <a href="/" className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-purple-200 bg-white px-4 py-3 font-black text-purple-800 hover:bg-purple-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700">
                <Home size={16} aria-hidden="true" />
                Return home
              </a>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
