# BabblyBloom — Google Play Console Submission Draft

> **Working draft — review before submitting.** SpeechBuddy is currently a web application. This document prepares the Play Console content answers, but it is not a substitute for an Android App Bundle, a privacy review, or legal review. The proposed new public-facing name is **BabblyBloom**.

## 1. Naming decision

| Field | Recommended value | Reason |
|---|---|---|
| App name | **BabblyBloom** | Child-friendly and materially distinct from the existing Google Play app named *SpeechBuddy*. A preliminary Play/web search found no obvious exact match. |
| Package name | `org.speechbuddy.babblybloom` | Must be set once in the Android build and cannot be reused after Play publishing. Confirm the final organisation namespace with the Android developer. |
| Developer name | **[Publisher’s legal or trading name]** | Must match the Play Console publisher identity. |
| Category | **Education** | The app’s primary purpose is guided speech and language practice. |

Google Play requires an app title of 30 characters or fewer and recommends a unique, accurate, general-audience-appropriate title. *BabblyBloom* is 11 characters. [1]

> **Important:** The name screen was limited to a preliminary search. Complete formal trademark, company-name, domain, and Play Console availability checks before committing to the brand.

## 2. Store listing copy

| Field | Proposed copy |
|---|---|
| App name | **BabblyBloom** |
| Short description | **Fun, guided speech practice and listening games for young children.** |
| App or game | **App** |
| Category | **Education** |
| Privacy policy URL | `https://speechbuddy.org/privacy` *(replace domain after brand migration, if applicable)* |
| Support email | **[Add a monitored publisher support email]** |

### Full description

**BabblyBloom** makes everyday speech practice feel like play.

Children can explore guided word practice, rhyming games, picture naming, short sentences, tongue twisters, and sing-along videos. Bright rewards, daily streaks, and gentle encouragement help families build a consistent practice routine together.

With a parent or guardian’s support, children can record a practice word and receive AI-assisted pronunciation feedback. Each activity is designed with large tap targets, clear prompts, and child-friendly celebrations.

**Explore learning activities**

* Guided voice practice with word categories and difficulty levels.
* Rhyming, picture naming, sentence repetition, and tongue-twister games.
* Sing-along video modeling with visual progress feedback.
* Optional parent account tools for saved stars, streaks, rewards, badges, and practice history.
* Guest mode for trying selected activities before creating an account.

**Built for parent-guided learning**

BabblyBloom is intended for children to use with parent or guardian involvement. Voice recording is optional and should be supervised by an adult. BabblyBloom provides practice feedback and is not a medical diagnosis, treatment, or replacement for advice from a qualified speech-language professional.

## 3. App content declarations

| Play Console question | Recommended answer for the current app | Notes before submission |
|---|---|---|
| Does your app contain ads? | **No** | There are no advertising SDKs or in-app ads in the current code. Do not add an ad SDK without updating Data safety and Families answers. |
| Target age groups | **5 & Under** and **6–8** | The stated product audience is ages 2–8. This triggers Google Play Families policy requirements. [2] |
| Is the app designed primarily for children? | **Yes** | The visual design, activities, and stated audience are child-focused. |
| Does the app allow users to share information publicly or communicate with others? | **No** | No chat, direct messaging, user-generated public feed, or child-to-child sharing exists. The optional social-media share card is initiated by the account holder and should remain parent-gated in the Android release. |
| Does the app contain violence, sexual content, gambling, drugs, or profanity? | **No** | Answer based on the current content. Re-check if future videos or content are added. |
| Does the app include unrestricted web browsing? | **No** | It embeds a curated sing-along playlist; it does not provide a browser. Confirm the Android wrapper does not expose unrestricted external browsing. |
| Content rating questionnaire category | **Education** | Complete the IARC questionnaire honestly in Play Console; its rating is determined by the answers. [3] |
| App access for review | **No special credentials required for core features** | Reviewers can use guest mode. If signed-in features are reviewed, provide a dedicated reviewer test account and instructions in Play Console. |

## 4. Data safety draft

> The Android build must be audited separately. The table below reflects the current website code, including its server-side services and browser analytics. Do not certify these answers until the final Android SDK list, WebView configuration, and permissions manifest are known.

| Data type in Play Console | Collect? | Purpose | Shared with third parties? | Current evidence |
|---|---:|---|---|---|
| Name and email address | Yes, when a parent signs in or donates | Account management, app functionality, payments | Service providers process it to provide auth and payments | Account schema and Stripe checkout metadata |
| Child name | Yes, if a parent saves a child profile | App functionality and personalised progress | Processed by cloud infrastructure; may be used in optional generated share cards | Child profile schema |
| Audio files / voice recordings | Yes, only when a user submits a voice exercise | App functionality: transcription and pronunciation feedback | Yes, sent to storage and AI transcription/feedback service providers at the app’s direction | Voice submission flow |
| Transcriptions, pronunciation score, and feedback | Yes, for signed-in attempts | App functionality and saved practice history | Processed by AI feedback service providers | Voice attempt schema and router |
| App activity / interactions | Yes | Analytics and service improvement | Analytics providers process it | Google Analytics and Umami tags |
| Device or other identifiers | **Verify in final Android build** | Analytics / security if used | **Verify** | A web analytics tag is currently present. Do not include an analytics SDK that collects Advertising ID in a child-directed Android build without Families-policy review. [4] |
| Purchase history / donation details | Yes, only when an adult pays | Payments, accounting, fraud prevention | Stripe and payment partners | Donation/subscription schema and webhook |

For the form’s security and deletion questions, use the following only after the launch blockers below are resolved:

| Data safety question | Submission-ready answer |
|---|---|
| Is data encrypted in transit? | **Yes**, if the Android app, API, storage, analytics, and payment flows use HTTPS/TLS only. Verify during Android testing. |
| Can users request data deletion? | **Not ready yet.** Implement the in-app and web deletion request path first; then answer **Yes** and link the request page. [5] |
| Is data collected from children? | **Yes.** The app is child-directed and handles child profile and optional microphone/voice data. Disclose microphone data and verify every SDK and AI provider meets the Families policy. [2] |

Google Play’s Data safety section must describe the data practices across every version distributed on Play, including collection, sharing, purpose, security, and deletion controls. [6]

## 5. Payments and monetisation

The current website exposes Stripe donations and subscription options. For an Android app distributed through Google Play:

| Current capability | Android submission decision |
|---|---|
| Donation with no benefit in the app | Keep **only after** a payment-policy review and place it behind an adult/parental gate. Do not promise a reward, feature, extra content, or advantage in exchange. |
| Monthly subscription or paid access to digital practice features | **Replace Stripe Checkout with Google Play Billing** in the Android build, or omit the subscription option from that build. Google Play requires Play Billing for subscriptions and other digital goods/services unless a stated exception applies. [7] |
| Child-facing donation button | **Do not ship as-is.** Add an adult gate before any external payment flow and avoid emotionally manipulative purchase prompts. Families policy restricts commercial content directed at children. [2] |

## 6. Launch blockers before Play submission

| Priority | Required action |
|---|---|
| Critical | Build a real Android App Bundle. A website alone cannot be uploaded to Play, and a child-focused app must not be merely a WebView of the website. [2] |
| Critical | Add an in-app account deletion path and a publicly accessible web deletion-request page. Google requires both for apps that support account creation. [5] |
| Critical | Add a monitored privacy/support email to the website policy and the Play listing. |
| Critical | Complete a vendor review for AI transcription, LLM feedback, authentication, analytics, storage, YouTube embeds, and Stripe to ensure each is permitted for child-directed use and is described accurately. |
| Critical | Remove or parental-gate donations in the child flow; replace digital subscriptions with Google Play Billing in the Android app. |
| High | Remove or reconfigure Google Analytics for the Android child-directed build so it does not collect Advertising ID or other prohibited identifiers from children. [4] |
| High | Use parent-mediated consent and supervision for account setup, microphone use, social sharing, and any payment action. |
| High | Replace the temporary privacy-contact notice at `/privacy` with a monitored address. |

## References

[1] [Google Play store listing guidance](https://support.google.com/googleplay/android-developer/answer/13393723?hl=en-GB)

[2] [Google Play Families Policies](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en)

[3] [Google Play content rating requirements](https://support.google.com/googleplay/android-developer/answer/9859655?hl=en)

[4] [Firebase Analytics data collection](https://support.google.com/firebase/answer/6318039)

[5] [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)

[6] [Google Play Data safety guidance](https://support.google.com/googleplay/answer/11416267?hl=en)

[7] [Google Play Payments policy guidance](https://support.google.com/googleplay/android-developer/answer/10281818?hl=en)
