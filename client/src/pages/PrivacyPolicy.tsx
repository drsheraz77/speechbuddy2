import React, { type ReactNode } from "react";
import { Link } from "wouter";

const EFFECTIVE_DATE = "August 15, 2026";
const PRIVACY_CONTACT_EMAIL = import.meta.env.VITE_PRIVACY_CONTACT_EMAIL as string | undefined;

function PolicySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-black text-gray-900">{title}</h2>
      <div className="space-y-3 text-sm leading-6 text-gray-600">{children}</div>
    </section>
  );
}

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-14">
      <header className="sticky top-0 z-20 border-b border-purple-100 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <Link href="/" className="text-xl text-purple-600 transition-colors hover:text-purple-800" aria-label="Back to home">
            ←
          </Link>
          <div>
            <h1 className="text-lg font-black text-gray-900">Privacy Policy</h1>
            <p className="text-xs font-medium text-gray-500">SpeechBuddy · Effective {EFFECTIVE_DATE}</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-7 px-4 pt-7">
        <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-sm">
          <p className="text-base font-bold leading-7 text-gray-800">
            SpeechBuddy is a practice-support app designed for children. Its parent-configured target-sound practice feature keeps child recordings and progress on the device by default.
          </p>
          <p className="mt-3 text-sm leading-6 text-gray-600">
            A parent or legal guardian should review this policy and supervise a child’s use of SpeechBuddy. This page describes the current website and must be reviewed again before an Android release, especially if the Android app adds SDKs, permissions, advertising, or new features.
          </p>
        </div>

        <PolicySection title="1. Information we collect">
          <div className="overflow-x-auto rounded-2xl border border-purple-100">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-purple-50 text-xs font-black uppercase tracking-wide text-purple-800">
                <tr>
                  <th className="px-4 py-3">Information</th>
                  <th className="px-4 py-3">Why we use it</th>
                  <th className="px-4 py-3">When collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-100 bg-white">
                <tr>
                  <td className="px-4 py-3 font-semibold text-gray-800">Parent account details</td>
                  <td className="px-4 py-3">To sign in and provide the account.</td>
                  <td className="px-4 py-3">When a parent creates or uses an account.</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-gray-800">Child profile and practice progress</td>
                  <td className="px-4 py-3">To show names, stars, streaks, rewards, badges, and completed activities.</td>
                  <td className="px-4 py-3">When a parent saves a child profile or the child completes an activity while signed in.</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-gray-800">Local child practice recordings and parent marks</td>
                  <td className="px-4 py-3">To let a parent replay an attempt and record a private practice note.</td>
                  <td className="px-4 py-3">Only in the parent-configured practice feature; recordings remain in the browser and auto-delete after 7 days.</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-gray-800">Optional one-time comparison recording</td>
                  <td className="px-4 py-3">To return a limited transcription-based practice cue when a parent explicitly turns on and requests that feature.</td>
                  <td className="px-4 py-3">Only for the individual recording a parent chooses to send; SpeechBuddy does not save the audio or transcript after the response.</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-gray-800">Donation and subscription records</td>
                  <td className="px-4 py-3">To process payments, maintain donation history, and manage subscription status.</td>
                  <td className="px-4 py-3">Only if an adult chooses to donate or subscribe.</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-gray-800">Usage and device information</td>
                  <td className="px-4 py-3">To understand site usage, improve the service, and keep it reliable.</td>
                  <td className="px-4 py-3">When the website is used, through analytics services.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </PolicySection>

        <PolicySection title="2. How we use information">
          <p>We use information to run speech-practice activities, maintain optional account features, prevent misuse, provide customer support, process optional payments, and understand how people use the service. We do not use children’s local recordings or child practice history for behavioural advertising.</p>
          <p>By default, the parent-configured practice feature does not upload recordings for automated speech recognition or a pronunciation pass/fail score. A parent or therapist listens back and marks the attempt privately on the device. A parent can separately enable and request an optional one-time remote transcription comparison; its percentage is a limited practice cue, not a diagnosis, treatment recommendation, or pass/fail score.</p>
        </PolicySection>

        <PolicySection title="3. Service providers and sharing">
          <p>We use service providers that process information for account, infrastructure, analytics, and optional payments. By default, the parent-configured local practice feature does not send a child’s recording or local practice history to a server, AI provider, or other third party. If a parent explicitly enables and requests optional remote comparison, the chosen recording is sent once to the transcription service to return a limited practice cue; SpeechBuddy does not save the audio or transcript after the response.</p>
          <p>Stripe processes payment details directly. We do not store full payment-card numbers. We may store limited payment records such as a Stripe payment identifier, donation amount, currency, payment status information, and an email address supplied through checkout.</p>
          <p>Our Sing-Along Videos feature embeds YouTube content. When a video is played, YouTube may process technical and playback information under its own policies. We use the privacy-enhanced YouTube embed domain where available.</p>
          <p>We do not sell children’s personal information. We do not provide a child social network, public chat, or child-to-child sharing feature.</p>
        </PolicySection>

        <PolicySection title="4. Children’s privacy and parental involvement">
          <p>SpeechBuddy is designed for child-focused practice support. A parent or guardian should supervise recording activities and uses the local parent controls to select targets, hear recordings, mark practice outcomes, and delete local recordings. The local feature uses a first name or nickname and an age band only; it does not require a child email or date of birth.</p>
          <p>Before an Android release directed to children, the publisher must verify that all Android SDKs, analytics settings, microphone handling, payment flows, and AI providers meet the applicable Google Play Families requirements and children’s privacy laws.</p>
        </PolicySection>

        <PolicySection title="5. Retention and security">
          <p>Local practice recordings auto-delete after 7 days and can be deleted immediately with the parent control. Local practice history remains on the device until the parent clears browser data. The feature does not sync local recordings or practice history; any future sync would require a separate opt-in explanation. Account and payment records are retained only where reasonably needed to provide optional account and payment features.</p>
        </PolicySection>

        <PolicySection title="6. Your choices and data-deletion requests">
          <p>A parent or guardian may stop using SpeechBuddy at any time and may request deletion of a child profile, saved exercise history, and related account data. Payment records may be retained where necessary for accounting, fraud prevention, chargebacks, or legal compliance.</p>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
            <p className="font-black">Account and data deletion requests</p>
            <p className="mt-1">A parent or guardian can securely start a deletion request while signed in. For privacy questions or help with a deletion request, email{" "}
              {PRIVACY_CONTACT_EMAIL ? (
                <a className="font-black underline underline-offset-2" href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>{PRIVACY_CONTACT_EMAIL}</a>
              ) : (
                <span className="font-black">the publisher’s privacy contact</span>
              )}.
            </p>
            <Link href="/delete-account" className="mt-3 inline-block rounded-xl bg-amber-900 px-4 py-2 text-xs font-black text-white transition-transform active:scale-95">
              Request account deletion
            </Link>
          </div>
        </PolicySection>

        <PolicySection title="7. Changes to this policy">
          <p>We may update this policy when our practices or the service change. We will post the updated version on this page and revise the effective date.</p>
        </PolicySection>

        <footer className="pb-3 pt-2 text-center text-xs text-gray-500">
          <Link href="/" className="font-bold text-purple-600 hover:text-purple-800">Return to SpeechBuddy</Link>
        </footer>
      </main>
    </div>
  );
}
