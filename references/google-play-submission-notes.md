# Google Play Submission Notes

Research recorded on 2026-08-15 for the SpeechBuddy Android submission.

Google Play’s Data safety section requires developers to describe all data collection, sharing, handling, and the purposes of use across every version of the app distributed through Google Play. Its User Data policy also requires transparent disclosure of access, collection, use, handling, and sharing, including through third-party SDKs and AI services. The developer remains responsible for compliant third-party integrations.

Google Play Families policy is relevant because SpeechBuddy is designed for children aged 2–8 and uses child-oriented visual language. The policy requires accurate Target Audience, Data safety, and content-rating disclosures; a privacy policy that accurately reflects collection and handling; disclosure of microphone sensor data; and compliance with applicable children’s privacy laws. Child-directed apps must not use unapproved child-directed APIs or SDKs, targeted advertising, location collection, or persistent advertising/device identifiers.

Sources:

1. [Google Play User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en)
2. [Google Play Data safety guidance](https://support.google.com/googleplay/answer/11416267?hl=en)
3. [Google Play Families Policies](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en)

## Name availability note

An existing Google Play listing named **SpeechBuddy** is active as an English-speaking practice app by another developer. The proposed replacement should therefore be materially distinct from this name and from existing child speech brands such as SpeechBloom and VoiceBloom. A preliminary web and Play search found no obvious exact marketplace match for **BabblyBloom**. This is only a preliminary naming screen, not a trademark or domain-clearance opinion. The owner should conduct formal trademark and domain checks before publishing.

Source: [Existing SpeechBuddy Google Play listing](https://play.google.com/store/apps/details?id=com.english_ai_app&hl=en_US)

## Analytics and payments

The current web app loads Google Analytics through `gtag.js` and also includes Umami analytics. Analytics collection therefore must be verified against the final Android packaging. If the Android app uses Google Analytics for Firebase, Google’s documentation states that its default Android implementation collects usage, device, geography, and app-instance data and, by default, the Android Advertising ID. A child-directed app should not ship this default collection without a Families-policy review and appropriate configuration.

Stripe Checkout processes donation or subscription payment information. The SpeechBuddy database stores a Stripe payment-intent identifier, donation amount, currency, and donor email when supplied by Stripe; it does not store card numbers. Stripe’s own policy describes transaction data as including information such as name, email address, payment method details, amount, date, payment status, and subscription status.

Google Play requires Play Billing for subscriptions and other digital goods or services distributed through Google Play, unless an allowed exception applies. Therefore, before releasing an Android build, the existing Stripe-based monthly support/subscription path should be removed from the Android build or replaced with Google Play Billing. A genuine voluntary donation that provides no in-app feature, content, or advantage should be reviewed separately against the current Payments policy before display to child users.

Sources:

4. [Firebase Analytics data collection](https://support.google.com/firebase/answer/6318039)
5. [Stripe Privacy Policy](https://stripe.com/privacy)
6. [Google Play Payments policy guidance](https://support.google.com/googleplay/android-developer/answer/10281818?hl=en)

## Account deletion gap

SpeechBuddy uses parent accounts. Google Play requires an app that enables account creation to provide both an in-app path to request deletion of the account and associated data, and a web resource where users can request account and associated-data deletion. The current website has a privacy policy route but does **not** yet have a working in-app or web deletion-request workflow. This must be implemented before Android submission.

Sources:

7. [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)
8. [Google Play store listing guidance](https://support.google.com/googleplay/android-developer/answer/13393723?hl=en-GB)
9. [Google Play content rating requirements](https://support.google.com/googleplay/android-developer/answer/9859655?hl=en)
