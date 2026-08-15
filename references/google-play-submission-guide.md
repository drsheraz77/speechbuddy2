# BabblyBloom — Google Play Submission Guide

> **Review before submission.** This guide is based on the current SpeechBuddy web application. It does not replace an Android build review, a trademark search, or advice from a qualified privacy professional.

## Recommended new name

Use **BabblyBloom** as the Google Play title. The existing name **SpeechBuddy** is already used by an active Google Play app, so reusing it would create marketplace confusion. A preliminary web and Play search found no obvious exact match for BabblyBloom, but this is not a trademark, company-name, domain, or Play Console availability clearance.

| Google Play field | Final recommended value |
|---|---|
| App name | **BabblyBloom** |
| App type | **App** |
| Category | **Education** |
| Suggested package name | `org.speechbuddy.babblybloom` |
| Privacy Policy URL | `https://speechbuddy.org/privacy` |
| Support and privacy email | **driris@gmail.com** |

Google Play requires a title of 30 characters or fewer and expects titles to be accurate, unique, and appropriate for a general audience. [1]

## Copy-ready store listing

| Field | Submission text |
|---|---|
| Short description | **Fun, guided speech practice and listening games for young children.** |
| Full description | **BabblyBloom makes everyday speech practice feel like play.** Children can explore guided word practice, rhyming games, picture naming, short sentences, tongue twisters, and sing-along videos. Bright rewards, daily streaks, and gentle encouragement help families build a consistent practice routine together.\n\nWith a parent or guardian’s support, children can record a practice word and receive AI-assisted pronunciation feedback. Each activity uses large tap targets, clear prompts, and child-friendly celebrations.\n\n**Explore learning activities**\n• Guided voice practice with word categories and difficulty levels.\n• Rhyming, picture naming, sentence repetition, and tongue-twister games.\n• Sing-along video modelling with visual progress feedback.\n• Optional parent account tools for saved stars, streaks, rewards, badges, and practice history.\n• Guest mode for trying selected activities before creating an account.\n\n**Built for parent-guided learning**\nBabblyBloom is intended for children to use with parent or guardian involvement. Voice recording is optional and should be supervised by an adult. BabblyBloom provides practice feedback and is not a medical diagnosis, treatment, or replacement for advice from a qualified speech-language professional. |

The short description is within Google Play’s 80-character guidance, and the full description focuses on functionality without testimonials, rankings, price claims, or unverified medical outcomes. [1]

## App content and rating answers

| Play Console question | Answer for the current app | Reason |
|---|---|---|
| Does the app contain ads? | **No** | Current code includes no advertising SDK or ad placement. |
| Is the app designed primarily for children? | **Yes** | The stated product audience is ages 2–8 and the UI/content are child-focused. |
| Target age groups | **5 & Under** and **6–8** | Matches the stated ages 2–8. |
| Does the app permit public sharing or user-to-user communication? | **No** | No chat, public profile, user-generated public feed, or child-to-child messaging exists. |
| Does the app contain violence, sexual content, gambling, drugs, profanity, or unrestricted web browsing? | **No** | The current activities are child-focused educational exercises and a curated video playlist. |
| Category for the IARC rating questionnaire | **Education** | Complete the questionnaire in Play Console with these answers and re-check them when features change. |
| Review access | **Guest mode: no account required for core practice.** | If reviewers need account-only tools, provide a dedicated review account and instructions. |

Because BabblyBloom includes children in its target audience, Google Play Families policy applies. The final Android release must accurately disclose child data, microphone access, third-party services, and any SDKs. [2] [3]

## Data safety answers — current-state draft

> **Do not submit this table unchanged until an Android-specific SDK and permissions review is complete.** The current website loads Google Analytics and Umami, processes optional voice attempts using AI services, stores account/progress records, embeds YouTube videos, and uses Stripe for payments.

| Data category | Collect? | Use | Recipient / processor |
|---|---:|---|---|
| Parent name and email | Yes, on sign-in or payment | Account functionality; payment-related support | Authentication and payment providers |
| Child name and progress | Yes, when a parent saves a profile | Personalised activities, stars, streaks, badges, parent progress view | Cloud infrastructure providers |
| Voice recordings, transcription, and pronunciation feedback | Yes, only after a user records and submits practice audio | Transcription and AI-assisted feedback | Secure storage plus AI transcription/feedback providers |
| App interactions and technical usage data | Yes | Service analytics and improvement | Google Analytics and Umami; audit final Android build separately |
| Donation/subscription records | Yes, only when an adult pays | Payment processing, accounting, fraud prevention | Stripe and financial partners |
| Advertising/device identifiers | **Verify before release** | Not needed for core child practice | Do not ship child-directed analytics that collect Advertising ID without a Families-policy review |

For the security and deletion questions, the final Android release should answer **Data encrypted in transit: Yes** only after confirming HTTPS/TLS for the app, APIs, storage, analytics, and payment paths. The website now provides a signed-in deletion-request flow at `/delete-account`; before Android submission, verify that the Android build exposes the same flow and that deletion requests are processed within the publisher’s stated timeframe. Google requires comprehensive Data safety disclosures across all distributed versions. [4]

## Payment answer

The existing website includes Stripe donations and subscription options. In an Android app distributed through Google Play, a subscription or other paid digital practice benefit should use **Google Play Billing**, unless a documented exception applies. A genuine voluntary donation that gives no app feature, content, or advantage should be reviewed separately and placed behind an adult/parental gate. Do not ship the current child-facing donation flow unchanged. [5]

## Required before Android submission

| Priority | Action |
|---|---|
| Critical | Build and test a real Android App Bundle. The current project is a web application; a child-focused Play app must not be merely a website WebView. [2] |
| Complete on web | The privacy page displays **driris@gmail.com** for privacy and deletion-request help. Use the same address in the Play listing only if it is actively monitored. |
| Complete on web | A signed-in deletion-request flow is available at `/delete-account`. Surface the same path from the Android build and establish an operating process to action requests. Google requires both an in-app and web route for apps that support account creation. [6] |
| Critical | Conduct a vendor review for authentication, AI transcription/feedback, analytics, storage, YouTube, and Stripe to confirm child-directed suitability and truthful Data safety responses. |
| Critical | Remove or parental-gate payments in child flows, and use Google Play Billing for digital subscriptions. |
| High | Reconfigure or remove analytics in the Android child-directed release if it would collect Advertising ID or other prohibited identifiers. [7] |

## References

[1] [Google Play store listing guidance](https://support.google.com/googleplay/android-developer/answer/13393723?hl=en-GB)

[2] [Google Play Families Policies](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en)

[3] [Google Play content rating requirements](https://support.google.com/googleplay/android-developer/answer/9859655?hl=en)

[4] [Google Play Data safety guidance](https://support.google.com/googleplay/answer/11416267?hl=en)

[5] [Google Play Payments policy guidance](https://support.google.com/googleplay/android-developer/answer/10281818?hl=en)

[6] [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)

[7] [Firebase Analytics data collection](https://support.google.com/firebase/answer/6318039)
