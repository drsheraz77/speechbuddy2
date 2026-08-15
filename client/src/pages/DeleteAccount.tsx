import { useState } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";

export default function DeleteAccount() {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const [confirmation, setConfirmation] = useState("");
  const utils = trpc.useUtils();
  const { data: pendingRequest, isLoading } = trpc.profile.accountDeletionStatus.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const requestDeletion = trpc.profile.requestAccountDeletion.useMutation({
    onSuccess: async (result) => {
      await utils.profile.accountDeletionStatus.invalidate();
      toast.success(
        result.created
          ? "Your deletion request has been received."
          : "A deletion request is already being processed."
      );
      setConfirmation("");
    },
    onError: (error) => toast.error(error.message || "We could not submit your request."),
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 px-4 py-16">
        <main className="mx-auto max-w-lg rounded-3xl border border-purple-100 bg-white p-7 text-center shadow-md">
          <div className="text-5xl">🔒</div>
          <h1 className="mt-4 text-2xl font-black text-gray-900">Request account deletion</h1>
          <p className="mt-3 text-sm leading-6 text-gray-600">
            Please sign in to the parent account you want to delete. This protects children’s saved practice information from accidental or unauthorised requests.
          </p>
          <button
            onClick={() => { window.location.href = getLoginUrl(); }}
            className="mt-6 w-full rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 px-5 py-3 font-black text-white shadow-sm transition-transform active:scale-95"
          >
            Sign in to continue
          </button>
          <Link href="/privacy" className="mt-4 inline-block text-sm font-bold text-purple-600 hover:text-purple-800">
            ← Back to Privacy Policy
          </Link>
        </main>
      </div>
    );
  }

  const requestedOn = pendingRequest?.requestedAt
    ? new Date(pendingRequest.requestedAt).toLocaleDateString()
    : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 px-4 py-10">
      <main className="mx-auto max-w-xl space-y-5">
        <Link href="/parent" className="inline-flex items-center gap-2 text-sm font-bold text-purple-700 hover:text-purple-900">
          ← Back to Parent View
        </Link>

        <section className="rounded-3xl border border-red-100 bg-white p-7 shadow-md">
          <div className="flex items-start gap-4">
            <span className="text-4xl" aria-hidden="true">🗑️</span>
            <div>
              <h1 className="text-2xl font-black text-gray-900">Delete your SpeechBuddy account</h1>
              <p className="mt-2 text-sm leading-6 text-gray-600">
                This sends a deletion request to the SpeechBuddy publisher for your parent account, child profile, saved practice progress, rewards, and saved voice-attempt records.
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            <strong>What may be retained:</strong> payment and donation records may be kept where necessary for accounting, fraud prevention, chargebacks, or legal obligations. Your payment-card details are handled by Stripe and are not stored in SpeechBuddy.
          </div>

          {isLoading ? (
            <p className="mt-6 text-sm font-semibold text-gray-500">Checking your request status…</p>
          ) : pendingRequest ? (
            <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 p-5 text-green-900">
              <p className="font-black">✓ Your deletion request is being processed</p>
              <p className="mt-1 text-sm">Submitted {requestedOn}. You do not need to send another request.</p>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              <label htmlFor="delete-confirmation" className="block text-sm font-bold text-gray-800">
                Type <span className="rounded bg-red-50 px-1.5 py-0.5 font-black text-red-700">DELETE</span> to confirm
              </label>
              <input
                id="delete-confirmation"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="off"
                className="w-full rounded-2xl border border-gray-300 px-4 py-3 font-semibold uppercase outline-none transition focus:border-red-500 focus:ring-4 focus:ring-red-100"
                placeholder="DELETE"
              />
              <button
                disabled={confirmation !== "DELETE" || requestDeletion.isPending}
                onClick={() => requestDeletion.mutate({ confirmation: "DELETE" })}
                className="w-full rounded-2xl bg-red-600 px-5 py-3 font-black text-white shadow-sm transition-transform hover:bg-red-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {requestDeletion.isPending ? "Sending request…" : "Request account deletion"}
              </button>
            </div>
          )}
        </section>

        <button
          onClick={() => setLocation("/privacy")}
          className="mx-auto block text-sm font-bold text-purple-600 hover:text-purple-800"
        >
          Read the Privacy Policy
        </button>
      </main>
    </div>
  );
}
