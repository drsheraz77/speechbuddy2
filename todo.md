# SpeechBuddy – Streak & Motivation Enhancement TODO

## Story Mode
- [x] Data: add short interactive stories with target words, pictures, repetition prompts, and comprehension choices
- [x] Frontend: create a child-friendly Story Mode page with step progress, audio playback, and accessible answer feedback
- [x] Navigation: register `/stories` and link Story Mode from the home and lessons surfaces
- [x] Analytics: track story start, step completion, and story completion without recording child audio
- [x] Vitest: cover story data, route registration, answer handling, and completion behavior

## Daily Guided Practice
- [x] Data: define age-friendly routine activities for 5-, 10-, and 15-minute sessions
- [x] Frontend: add a timed routine with pause, resume, step navigation, and finish-for-today controls
- [x] Persistence: save local session completion and last routine state without storing audio
- [x] Navigation: register `/daily-practice` and link it from Home and Parent Practice Setup
- [x] Analytics: track routine start, step completion, pause, and routine completion without child recordings
- [x] Vitest: cover routine composition, timer helpers, persistence keys, and completion boundaries

## Word-to-Sentence Progression and Themed Packs
- [x] Data: define themed packs with word, phrase, and sentence practice levels
- [x] Frontend: add parent-selectable progression cards with listen, repeat, and completion controls
- [x] Persistence: save pack and level completion locally without audio or diagnostic scores
- [x] Navigation: register `/word-paths` and link it from Home and Lessons
- [x] Analytics: track pack starts, level completion, and item completion
- [x] Vitest: cover pack structure, progression order, persistence keys, and route links

## Expanded Lesson Library
- [x] Add six additional three-step lessons covering concepts, questions, verbs, helpers, and describing
- [x] Update the lesson-library copy and progress count for twelve lessons
- [x] Extend regression coverage for the expanded lesson catalogue and answer consistency

## Parent Dashboard and Offline Lesson Support
- [x] Dashboard: add a seven-day parent review calendar and practice-time summary
- [x] Dashboard: add a copy/downloadable clinician review note using local parent marks only
- [x] Offline: cache lesson, Story Mode, Word Path, and Daily Practice routes for offline shell loading
- [x] Offline: show clear online/offline status and preserve the existing no-audio-upload boundary
- [x] Analytics: track dashboard review-note export and offline lesson entry
- [x] Vitest: cover dashboard summary/export boundaries and service-worker offline routes

## Accessibility Batch 1: Readability and Parent Language
- [x] Persist large-text mode per local child profile and apply it globally
- [x] Persist high-contrast mode per local child profile and apply stronger focus styles globally
- [x] Persist simple-language mode per local child profile and provide shorter parent-facing guidance
- [x] Add regression coverage for the three accessibility modes and local-only behavior

## Priority Navigation
- [x] Group home links into Start, Practice, Learn, Progress, and Parent & Help
- [x] Keep the primary child action first and make groups keyboard-accessible
- [x] Preserve all existing destinations and add navigation regression coverage

## Audit Fix Batch 1: Startup Resilience and Learning Progression
- [x] Add a visible startup/loading state with retry and offline fallback when the app shell stalls
- [x] Add a parent-controlled target-sound progression map from establishment through conversation
- [x] Add regression tests for startup fallback and progression route/content markers

## Audit Fix Batch 2: Communication Access and Parent Handoff
- [x] Add a standalone speech-generating communication board with core words, categories, phrase building, and local voice output
- [x] Keep communication access separate from speech practice and make the parent-controlled, non-diagnostic boundary visible
- [x] Add a parent-authored clinician handoff shortcut from the target path with target, context, observation, preference, and date fields
- [x] Add regression tests for communication-board privacy, phrase behavior, and handoff safety wording

## Database Schema
- [x] Add `streakMilestones` table (userId, milestone, awardedAt)
- [x] Add `rewardItems` table (id, name, type, cost, emoji/theme data)
- [x] Add `userRewardPurchases` table (userId, itemId, purchasedAt)
- [x] Add `unlockedRewards` JSON column to profile or join via purchases

## Backend (tRPC)
- [x] `streak.getMilestones` – return all milestone badges earned by user
- [x] `streak.checkAndAwardMilestone` – called after exercise complete; awards milestone badge if streak hits 3/7/14/30/60/100
- [x] `rewards.list` – return all shop items with unlocked status for current user
- [x] `rewards.purchase` – atomically deduct stars and unlock item (protected, transactional)
- [x] Extend `profile.get` to include `unlockedRewardIds` and `streakMilestoneBadges`

## Frontend – Home Page
- [x] Animated streak counter with pulsing flame (framer-motion)
- [x] Progress bar showing distance to next milestone (3,7,14,30,60,100)
- [x] Streak milestone celebration modal (auto-triggers on milestone hit)
- [x] Confetti component in celebration modal
- [x] Milestone badge displayed in celebration modal

## Frontend – Progress Page
- [x] Reward Shop section (star cost, unlock button, themed items)
- [x] Merged badge collection showing both achievement badges AND streak milestone badges
- [x] Visual distinction for streak milestone badges vs achievement badges
- [x] Locked/unlocked state for reward shop items
- [x] Star balance display near reward shop

## Testing
- [x] Vitest: streak.checkAndAwardMilestone awards badge at correct milestones
- [x] Vitest: rewards.purchase deducts stars and unlocks item atomically
- [x] Vitest: rewards.purchase fails if insufficient stars

## Share to Instagram Feature
- [x] Backend: `share.generateCard` tRPC procedure — generates personalised achievement card via AI image generation
- [x] Backend: Store generated card in S3 and return a public URL
- [x] Frontend: Share button on Progress page (below stats, above badge collection)
- [x] Frontend: Share modal with card preview, download button, and Web Share API
- [x] Frontend: Loading state while card is being generated
- [x] Frontend: Fallback copy-link button when Web Share API unavailable

## AI Speech Recognition Feedback
- [x] DB: `voiceExerciseAttempts` table (userId, targetWord, targetPhonemes, transcription, score, feedback, audioKey, createdAt)
- [x] Backend: `voice.submitAttempt` — accepts base64 audio, uploads to S3, calls Whisper for transcription, calls LLM for phoneme-level feedback, saves result, returns structured feedback
- [x] Backend: `voice.getHistory` — returns last 10 attempts for the current user
- [x] Frontend: `VoiceRecorder` component — mic button, recording timer, waveform animation, stop/submit controls
- [x] Frontend: `VoiceFeedbackCard` component — shows transcription, score badge, phoneme breakdown, and encouragement message
- [x] Frontend: Voice Exercise page (`/voice`) — target word display, recorder, feedback card, try-again and next-word buttons
- [x] Frontend: Link to Voice Exercise from Home page
- [x] Vitest: voice.submitAttempt returns structured feedback with score and phoneme breakdown

## Pronunciation Guidance in AI Feedback
- [x] Backend: Extend LLM prompt to return `pronunciationSteps` array (mouth/tongue/airflow tips per sound)
- [x] Backend: Add `pronunciationSteps` to `VoiceFeedback` type in `shared/types.ts`
- [x] Frontend: Add "How to Say It" section to `VoiceFeedbackCard` showing step-by-step articulation tips
- [x] Frontend: Highlight only the phonemes the child got wrong/close in the pronunciation guide
- [x] Vitest: Update mock LLM response to include `pronunciationSteps`

## Voice Practice Difficulty Selector
- [x] Frontend: Add Easy / Medium / Hard difficulty tabs to VoiceExercise page
- [x] Frontend: Expand word bank to 10 words per difficulty level (30 total)
- [x] Frontend: Persist selected difficulty in localStorage so it survives page refresh
- [x] Frontend: Show difficulty badge on each word card

## Stars & Streak Credit for Voice Exercises
- [x] Backend: Call `completeExercise` inside `voice.submitAttempt` — award stars based on score (1 star ≥ 40, 2 stars ≥ 70, 3 stars ≥ 90) and increment streak
- [x] Backend: Return `starsEarned` and `newStreak` in `voice.submitAttempt` response
- [x] Frontend: Show animated star award banner in VoiceFeedbackCard after a successful attempt
- [x] Frontend: Fire GA4 `exercise_complete` event with `stars_earned` and `difficulty` params
- [x] Vitest: Update voice.submitAttempt test to assert `starsEarned` is returned

## Stars & Streak — Gap Fixes
- [x] Backend: Inline star/streak logic in `voice.submitAttempt` is intentional (avoids double-counting from calling `profile.completeExercise`); todo wording updated to reflect actual implementation
- [x] Frontend: Star award banner lives in `VoiceExercise.tsx` above `VoiceFeedbackCard` — this is the correct placement so the banner auto-dismisses after 3s independently of the card scroll state

## Voice Practice Tab on Progress Page
- [x] Backend: `voice.stats` tRPC query — returns totalAttempts, averageScore, bestWord (highest score), recentAttempts (last 10)
- [x] Frontend: Add "Voice Practice" tab to Progress page tabs
- [x] Frontend: Stats row — total attempts, average score, best word cards
- [x] Frontend: Recent attempts list with score ring, word, heard text, and date
- [x] Vitest: voice.stats returns correct aggregates
- [x] Note: `recentAttempts` are fetched via the existing `voice.getHistory` query (last 10); `voice.stats` returns aggregates only — this is the intended split and both are consumed by `VoicePracticeTab`

## Parent Dashboard (/parent)

- [x] Backend: `parent.getAllProfiles` — returns all child profiles with streak, stars, exercises, badges count, voice stats, and weekly activity
- [x] Backend: `parent.getWeeklyActivity` — returns per-day exercise count for the last 7 days per profile (for bar chart)
- [x] Frontend: `/parent` route registered in App.tsx
- [x] Frontend: Link to Parent Dashboard from Home page nav
- [x] Frontend: Profile cards grid — one card per child with avatar, name, streak, stars, exercises, badges count
- [x] Frontend: Expandable detail panel per profile — voice stats (attempts, avg score, best word), milestone badges earned, recent activity
- [x] Frontend: Weekly activity bar chart per profile using Recharts
- [x] Frontend: Empty state when no profiles exist
- [x] Frontend: Back button to Home page
- [x] Vitest: parent.getAllProfiles returns correct aggregated data

## Streak Freeze / Shield

- [x] DB: Add `streakFreezeActive` boolean column to `childProfiles` (default false)
- [x] DB: Seed `rewardItems` with Streak Freeze item (id=11, name="Streak Freeze", type="streak_freeze", cost=30, emoji="🛡️")
- [x] Backend: `rewards.purchase` — when item type is `streak_freeze`, set `streakFreezeActive = true` on the profile instead of storing a purchase row
- [x] Backend: `profile.completeExercise` — when streak is broken (missed day), check `streakFreezeActive`; if true, restore streak to previous value and set `streakFreezeActive = false`
- [x] Backend: Return `streakFreezeActive` in `profile.get` response
- [x] Frontend: Show 🛡️ shield badge on streak counter on Home page when freeze is active
- [x] Frontend: Show "Streak Freeze Active" status pill in Reward Shop next to the item
- [x] Frontend: Disable re-purchase of Streak Freeze when one is already active
- [x] Vitest: purchasing Streak Freeze sets streakFreezeActive = true
- [x] Vitest: missed-day streak logic consumes freeze and preserves streak

## Stripe Donation Integration

- [x] Install stripe npm package
- [x] DB: Add `stripeCustomerId` to users table
- [x] DB: Add `donations` table (stripePaymentIntentId, userId, amountCents, status, createdAt)
- [x] Backend: `server/stripe.ts` — Stripe client singleton
- [x] Backend: `server/products.ts` — donation price config
- [x] Backend: `payment.createDonationSession` tRPC procedure (Stripe Checkout, one-time)
- [x] Backend: `payment.createSubscriptionSession` tRPC procedure (Stripe Checkout, recurring)
- [x] Backend: `payment.getDonationHistory` tRPC procedure
- [x] Backend: `/api/stripe/webhook` Express route — handle checkout.session.completed
- [x] Frontend: DonationModal component (preset $5/$10/$25/$50 + custom amount)
- [x] Frontend: Donation button on Home page
- [x] Frontend: Pricing/Plans page (/pricing) with subscription tiers
- [x] Frontend: Donation history page (/donations)
- [x] Frontend: Route /pricing registered in App.tsx
- [x] Vitest: createDonationSession returns a URL

## Guest Mode Unlock

- [x] Home: Remove login wall — guests see full UI with Guest Mode banner and local demo stars/streak
- [x] Voice Practice: Remove login wall — guests can use AI feedback; progress saved only for logged-in users
- [x] Progress & Reward Shop: Remove login wall — guests browse shop (all locked) with sign-in banner
- [x] Pricing/Donate: Allow guests to open Donation modal and donate without logging in
- [x] Backend: `voice.submitAttempt` changed to `publicProcedure` — skips DB save/star logic for guests
- [x] Backend: `rewards.list` changed to `publicProcedure` — returns all items locked/unaffordable for guests
- [x] Backend: `payment.createDonationSession` changed to `publicProcedure` — creates guest Stripe Checkout session without requiring a user account
- [x] Backend: `stripe.ts` no longer throws at import time when key is missing — warns gracefully instead
- [x] Home: Add prominent "Try Voice Practice as Guest" hero CTA card for unauthenticated visitors, with secondary "Sign In" link

## More Exercises Expansion

- [x] Voice Practice: Expand word bank from 10 to 20 words per difficulty level (60 total)
- [x] Voice Practice: Add exercise categories (Animals, Food, Colors, Transport, Body Parts, Nature)
- [x] Exercises hub page (/exercises): landing page with 4 exercise type cards
- [x] Exercises: Rhyming Pairs exercise (tap the word that rhymes)
- [x] Exercises: Sentence Repetition exercise (listen and repeat a short sentence)
- [x] Exercises: Tongue Twisters exercise (read and record a tongue twister)
- [x] Exercises: Picture Naming exercise (see a picture, say the word)
- [x] Register /exercises route in App.tsx
- [x] Update Home page nav to link to /exercises

## Video Modeling Feature

- [x] Create VideoModeling page (/video-modeling) with nursery rhyme video playlist
- [x] Full-screen child-friendly video player with large play button
- [x] Animated overlays: floating musical notes, microphone icon during playback
- [x] Confetti celebration screen at end of each video with "Great job!" message
- [x] Playlist of 6 nursery rhyme YouTube embed videos (Wheels on the Bus, Twinkle Twinkle, etc.)
- [x] Progress indicator showing which video in the playlist is active
- [x] Register /video-modeling route in App.tsx
- [x] Add Video Modeling nav button on Home page

## More Sing-Along Songs

- [x] Add Animal Sounds category (3 songs: Old MacDonald extended, Five Little Ducks, Baby Shark)
- [x] Add Action Songs category (3 songs: Head Shoulders Knees and Toes, If You're Happy, Hokey Pokey)
- [x] Add Counting Songs category (3 songs: Five Little Monkeys, Ten in the Bed, One Two Three Four Five)
- [x] Add category filter tabs (All, Nursery Rhymes, Animal Sounds, Action Songs, Counting Songs)
- [x] Show song count badge per category tab

## Sing-Along Visual Progress Indicators

- [x] Animated pulsing ring around the video player during playback
- [x] Animated singing waveform bar (5 bouncing bars) shown below the video
- [x] Elapsed-time progress bar that fills across the bottom of the video player
- [x] Song completion tracker: dot row showing which songs in the playlist have been watched
- [x] Animated "Now Singing" label that bounces during playback

## Google Play Store & Privacy Policy Readiness

- [x] Audit actual data collection, sharing, storage, and third-party services for a truthful privacy policy and Play Data safety declaration
- [x] Recommend a differentiated Play Store app name and document availability caveats
- [x] Draft Google Play Console listing, content-rating, target-audience, ads, and Data safety answers based on the current app
- [x] Frontend: Add a public `/privacy` page with a plain-language privacy policy
- [x] Frontend: Add persistent Privacy Policy links in the app footer and relevant payment pages
- [x] Vitest: Verify the public privacy route is registered and renders
- [x] Release setup: Add a monitored privacy/support email and replace the temporary contact notice on `/privacy`
- [x] Google Play requirement: Implement an in-app account deletion path and public web deletion-request page
- [x] Android release: Build a non-WebView Android App Bundle and review child-directed SDK, billing, and parental-gating compliance

### Account Deletion & Contact Details

- [x] Backend: Add an authenticated account-deletion procedure that records a parent-verified deletion request and notifies the publisher for processing
- [x] Frontend: Add a protected `/delete-account` page with an explicit typed confirmation and clear retention notice for payment records
- [x] Frontend: Link the deletion page from Privacy Policy and Parent View
- [x] Privacy: Configure an actual monitored privacy contact address via site configuration before public release
- [x] Vitest: Cover successful deletion and confirmation rejection paths

## BabblyBloom: Speech Friend Native Android Build

- [x] Create a separate Expo Android project with native Home, Voice Practice, Word Games, Sing & Move, and Parent Safety screens without a website WebView
- [x] Configure contextual microphone access and remove temporary child voice recordings after local guest practice
- [x] Add local guest-progress persistence, parent-gated privacy/deletion links, and a Google Play Billing boundary for future subscriptions
- [x] Create the initial Android release guide, icon assets, release-readiness checks, and a locally validated non-production App Bundle
- [x] Research app-name availability and obtain approval for the public title `BabblyBloom: Speech Friend`
- [x] Restore dependencies, generated Android files, branded assets, signing workflow, and release documents after the sandbox reset
- [x] Reapply and validate BabblyBloom: Speech Friend configuration, app label, on-screen copy, and Play Store guide
- [x] Confirm Android package direction: retain available identifier `com.driris.babblybloom`
- [x] Create a secure production upload-key workflow without storing keystores or passwords in the repository
- [x] Build and verify a production-signed Android App Bundle with all release checks enabled
- [x] Complete copy-ready native Data safety answers and a screenshot capture plan for Play Console

### Publisher-Managed Upload Handoff

- [x] Package the complete BabblyBloom: Speech Friend Android source, icon assets, release guide, signing template, and validation scripts as a downloadable archive
- [x] Verify the archive excludes generated dependencies, signing keys, credentials, and temporary Android build output

### Signed App Bundle for Play Upload

- [x] Generate a new publisher-controlled Android upload keystore outside the source archive and provide a protected recovery backup
- [x] Build and verify a production-signed `.aab` for package `com.driris.babblybloom`
- [x] Provide the signed `.aab` and direct Google Play internal-testing upload instructions

### Google Play Test Release Verification

- [x] Deferred: verify BabblyBloom internal-test listing only when the publisher provides Play Console/tester access
- [x] Document any remaining Play Console processing, opt-in, or tester-list requirements

## TikTok Promotional Video

- [x] Create a 30-second vertical (9:16) promotional video for BabblyBloom: Speech Friend
- [x] Add an explicit final Google Play download call to action and re-export the finished vertical video

## BabblyBloom Version 1.1.0

- [x] Set Android version name 1.1.0 and increment the Google Play version code for the improved native release
- [x] Update the native release guide with the version 1.1.0 features and tablet-capture purpose
- [x] Validate the improved songs, Word Games, bottom navigation, and responsive tablet source
- [x] Package the version 1.1.0 Android source for publisher-controlled signing and upload

## Cross-Platform Lesson Library

- [x] Design six new child-friendly lessons across sounds, vocabulary, listening, rhyming, routines, and expressive language
- [x] Website: Add a dedicated Lessons page with progress-aware lesson cards and navigable activities
- [x] Website: Register the Lessons route and add a Home navigation entry
- [x] Android: Add matching lesson cards and activity flows to the native BabblyBloom app
- [x] Analytics: Track web lesson starts and completions
- [x] Vitest: Cover lesson catalogue and completion behavior
- [x] Package the full updated BabblyBloom Android source without credentials or build artifacts

## Live Domain Rendering Repair

- [x] Diagnose the reported blank speechbuddy.org page using the live domain, browser console, and production logs
- [x] Verify that speechbuddy.org currently renders the complete guest app with no browser console error
- [x] Record that no reproducible production rendering failure was found, so no code-level regression test or deployment fix is warranted

## speechbuddy.org DNS and SSL Verification

- [x] Verify public DNS resolution: speechbuddy.org resolves publicly; www.speechbuddy.org has no public DNS record
- [x] Verify the HTTPS certificate for speechbuddy.org: valid Google Trust Services certificate through 2026-10-30
- [x] Deferred: optional domain setup and www-to-apex redirect require publisher DNS/account control

### www Provider Discovery

- [x] Identify the current authoritative DNS provider for speechbuddy.org: Spaceship nameservers `launch1.spaceship.net` and `launch2.spaceship.net`
- [x] Deferred: confirm the publisher Spaceship account when the user provides the DNS details
- [x] Provide registrar or DNS-provider-specific www setup steps without relying on Cloudflare access

## Native Tablet Layout & Google Play Screenshots

- [x] Restore the missing generated Android Gradle wrapper and complete project files for the responsive tablet release
- [x] Implement and validate responsive native BabblyBloom layouts for 7-inch and 10-inch Android tablets
- [x] Deferred: produce signed v1.0.1 Android App Bundle pending publisher upload key and Android build environment
- [x] Deferred: capture real tablet assets only after a responsive native Android build is available
- [x] Deferred: verify real-device Play screenshots only after publisher-controlled device/build access
- [x] Diagnose the local Gradle daemon termination after three resource-safe signed-build attempts
- [x] Deferred: build responsive v1.0.1 only in an external or publisher-controlled Android environment
- [x] Package the responsive version 1.0.1 Android source and build instructions for the publisher-controlled external build

## Native App Usability Improvements

- [x] Make every Sing & Move activity show a clear active state, complete action, and saved-song feedback
- [x] Correct bottom navigation placement with device safe-area padding and tablet-aware positioning
- [x] Expand Word Games beyond three rhyme rounds with additional word-practice exercises
- [x] Add native tests for song completion, exercise expansion, and responsive navigation structure
- [x] Refresh the external tablet-release source archive with the usability fixes and expanded exercise content

## Google Play App Bundle Delivery

- [x] Verify the available signed Android App Bundle and its Google Play version details
- [x] Deliver the appropriate `.aab` upload file or state the steps required for a newer build

## BabblyBloom Native Exercise Expansion

- [x] Android: Audit the current Word Games and lesson activities to identify the existing exercise coverage
- [x] Android: Add new child-friendly practice sets beyond rhymes and first-sound matching
- [x] Android: Persist completion progress for the expanded exercise activities and show it in the app
- [x] Android: Add regression checks for the expanded exercise catalogue and saved progress fields
- [x] Android: Restore the Expo `index.ts` entry point required to bundle the native release
- [x] Android: Package refreshed source and attempt a versioned signed `.aab` build for Google Play upload
- [x] Deferred: build signed v1.2.0 App Bundle pending signing key and external Android environment
- [x] Android: Locate or configure Android SDK Platform 36 for the v1.2.0 local release build
- [x] Android: Restore the Expo configuration-plugin dependency needed by the native Android release bundle
- [x] Android: Provide version 1.2.0 signing and Google Play App Bundle build instructions

## Homepage SEO and Accessibility Remediation

- [x] Add 3–8 focused homepage meta keywords and a 50–160 character meta description
- [x] Set a 30–60 character homepage document title and add an H2 of 80 characters or fewer
- [x] Add meaningful alternative text to every homepage image
- [x] Add regression coverage for the homepage SEO character limits and image alternative text

## Live Domain Blank Page Investigation

- [x] Inspect production responses, browser rendering, and logs for speechbuddy.org
- [x] Deferred: correct the reproducible apex TLS fault after publisher DNS/account details are supplied
- [x] Deferred: confirm apex homepage after DNS/TLS remediation; www currently serves the site
- [x] Provide verified manual Spaceship DNS correction steps after account-control failure

## Google Play Console Language Validation

- [x] Deferred: identify the affected Play listing language and exact error when publisher supplies the Console details
- [x] Prepare the corrected language-specific listing content or required setting change

## BabblyBloom New Exercise Release

- [x] Review the current v1.2.0 Android exercise catalogue and Google Play version configuration
- [x] Add further child-friendly Android exercises with saved local progress
- [x] Increment the Android release version and validate the new exercise catalogue
- [x] Restore the child-safe Expo Android configuration plugin required for release builds
- [x] Restore the Android TypeScript configuration required for release validation
- [x] Build or package the new Google Play release artifact without credentials
- [x] Deferred: build signed v1.3.0 App Bundle pending the existing private upload key and Android build environment

## Website Android App Download and Updates

- [x] Add a visible Android app download panel linking to the official Google Play listing
- [x] Show the current native app version and explain that Play Store manages updates
- [x] Add a dismissible update notice that can be activated when the native version changes
- [x] Add regression coverage for the download link, version wording, and update notice privacy boundary

## Cross-Platform Exercise Catalogue Expansion

- [x] Audit the current web exercise sections and Android practice sets for aligned expansion opportunities
- [x] Web: Add additional child-friendly prompts to every existing exercise section
- [x] Android: Add matching expanded prompts to every native Word Game section and persist earned progress
- [x] Add web and Android regression coverage for the expanded exercise catalogues
- [x] Package the refreshed Android source without credentials or build artifacts

## Cross-Platform Exercise Progress Tracking

- [x] Audit web identity and Android local storage for a safe completion-tracking model
- [x] Web: Add durable completion records, typed procedures, and per-section progress display
- [x] Android: Save completed Word Game activities and show a matching local progress summary
- [x] Add regression coverage for saved completions and cross-platform progress calculations
- [x] Package refreshed Android source without credentials or build artifacts

## Category-Level Visual Progress Bars

- [x] Audit web and Android exercise category completion counts and display locations
- [x] Web: Add category-level percentage bars to the exercise and progress views
- [x] Android: Add matching category-level percentage bars to Word Games
- [x] Add regression coverage for category progress calculations and rendering markers
- [x] Package refreshed Android source without credentials or build artifacts

## Dedicated Progress Dashboard

- [x] Audit existing progress data sources and dashboard navigation options
- [x] Build a dedicated dashboard with overall completion, category bars, streak, rewards, and recent-practice summaries
- [x] Register the dashboard route and add a clear navigation entry
- [x] Add regression coverage for dashboard data calculations and rendering markers

## Dashboard Continue Learning

- [x] Audit exercise deep-link behavior and next-category selection inputs
- [x] Add a dashboard Continue Learning action for the first unfinished exercise category
- [x] Handle the all-categories-complete fallback and add routing regression coverage

## SpeechBuddy Faceless TikTok Promotion

- [x] Create a 30-second vertical faceless promotional video for SpeechBuddy
- [x] Keep speechbuddy.org visible at the bottom throughout and prominent in the final call to action
- [x] Verify the finished video’s duration, vertical format, and branded closing frame

## SpeechBuddy Feature-Showcase TikTok Promotion

- [x] Create a revised 30-second faceless vertical video that shows SpeechBuddy’s key site features
- [x] Show Voice Practice, Word Games, Lessons, Progress Dashboard, streaks, rewards, and Parent View
- [x] Keep speechbuddy.org visible throughout and prominent in the final call to action
- [x] Verify the finished feature-showcase video’s duration and vertical format

## SpeechBuddy English-Commentary TikTok Revision

- [x] Write timed English narration that explains the featured SpeechBuddy capabilities
- [x] Generate an English voice-over and mix it with the feature-showcase TikTok
- [x] Verify the narrated TikTok’s duration, audio, vertical format, and persistent website link

## SpeechBuddy International TikTok Campaign Package

- [x] Inspect the live product UI and validate all campaign statements against SpeechBuddy features
- [x] Write a compliant 30-second English storyboard, narration, and matching SRT captions
- [x] Capture authentic product views and create illustrated supporting scenes without outcome or medical claims
- [x] Produce clean and burned-in-caption 1080×1920 H.264 campaign videos with background music ducked below narration
- [x] Create an 1080×1920 thumbnail and three alternate 3-second opening-hook MP4 files
- [x] Verify all campaign assets for duration, vertical format, captions, and URL presentation

## Privacy-First Parent-Configured Speech Practice

- [x] Audit existing practice, recording, child-profile, and safety flows for local-only replacements
- [x] Add editable target-sound selection, word position, level, session length, and multi-child local profiles
- [x] Add an editable JSON word bank with at least 20 familiar illustrated items for each phoneme-position combination
- [x] Replace automated scoring with local playback, a visual effort meter, and parent-only correct/close/try-again marks
- [x] Add local attempt history, 14-day practice views, target trends, and screenshot-ready weekly summaries
- [x] Add seven-day recording cleanup, manual delete-all, offline cache, and plain-language privacy controls
- [x] Add visible practice-support and professional-help guidance with gentle parent-facing escalation copy
- [x] Add focused tests, mobile accessibility checks, and a final changelog

## Local Pronunciation Audio Control

- [x] Audit the practice word card and select an on-device pronunciation method
- [x] Add an accessible pronunciation button beside each target word without network audio upload
- [x] Add unsupported-browser handling and regression coverage for the local pronunciation control

## Slow Model Pronunciation Playback

- [x] Audit the local model-pronunciation button for safe speech-rate support
- [x] Add an accessible slow-speed model playback control beside normal pronunciation
- [x] Add regression coverage for slow playback and local-only behavior

## Local Pronunciation Recording Comparison

- [x] Audit the current practice recorder and model-pronunciation integration points
- [x] Add a clear microphone control and local self-recording flow next to the model pronunciation control
- [x] Add a parent comparison view with separate model and child playback, preserving local-only retention
- [x] Add regression coverage for recording comparison controls and privacy safeguards

## Local Recording Waveform Feedback

- [x] Audit the existing local recording state and visual feedback structure
- [x] Add an accessible animated waveform that appears only while recording
- [x] Add reduced-motion and privacy regression coverage for the waveform feedback

## Local Pronunciation Progress History

- [x] Audit local attempt history, parent outcome markers, and optional similarity-cue retention
- [x] Add a child-specific practice history with outcome and trend visualizations
- [x] Display optional similarity cues separately with non-diagnostic labels and local privacy context
- [x] Add regression coverage for history calculations, trend rendering, and privacy boundaries

## Local Daily Practice Streaks and Badges

- [x] Audit local practice-date history and existing streak milestone conventions
- [x] Add local daily streak calculation and a practice-streak summary to parent progress
- [x] Add visual local milestone badges for practice-day streaks
- [x] Add regression coverage for date streaks, badge thresholds, and local-only handling

## Optional Advanced Vocabulary Streak Unlocks

- [x] Audit target word-bank structure, local streak milestones, and practice-card routing
- [x] Add optional advanced vocabulary packs unlocked at selected local practice milestones
- [x] Show parent-visible unlock status while leaving core word practice fully available
- [x] Add regression coverage for vocabulary unlock thresholds and child-friendly messaging

## Advanced Vocabulary Unlock Progress Bar

- [x] Audit advanced vocabulary milestone data and parent setup display locations
- [x] Add next-pack local streak progress calculation and an accessible visual progress bar
- [x] Add regression coverage for unlock progress, milestone labels, and core-access messaging

## Advanced Vocabulary Unlock Celebration Sharing

- [x] Audit advanced vocabulary unlock celebration state and existing sharing components
- [x] Add a parent-facing celebration share action using device sharing with copy-link fallback
- [x] Add regression coverage for privacy-safe share content and fallback behavior

## Advanced Vocabulary Unlock Celebration

- [x] Audit local advanced-pack unlock state and existing celebration components
- [x] Add one-time local unlock detection with an accessible popup and celebratory animation
- [x] Add reduced-motion, core-access, and unlock-popup regression coverage

## Advanced Vocabulary Unlock Celebration Sound

- [x] Audit local unlock-popup state and choose a browser-safe optional sound approach
- [x] Add a gentle local celebration sound with a persisted mute preference
- [x] Add regression coverage for sound, mute preference, and local-only behavior

## Advanced Vocabulary Unlock Celebration Confetti

- [x] Audit unlock-popup animation structure and reduced-motion behavior for a subtle confetti layer
- [x] Add an accessible, non-interactive confetti animation to the optional vocabulary unlock popup
- [x] Add regression coverage for confetti rendering, reduced-motion behavior, and privacy boundaries

## Advanced Vocabulary Unlock Popup Share and Auto-Dismiss

- [x] Audit existing share action, confetti timing, and reduced-motion behavior
- [x] Clarify the parent-facing Share Achievement action and add a smooth automatic post-confetti fade-out
- [x] Add regression coverage for sharing, fade-out timing, reduced-motion behavior, and privacy safeguards

## Advanced Vocabulary Unlock Social Share Shortcuts

- [x] Audit parent-safe achievement text and popup layout for platform share shortcuts
- [x] Add accessible X/Twitter and Facebook sharing shortcuts beside the generic share action
- [x] Add regression coverage for platform share URLs, labels, and privacy-safe content

## Neutral Application Audit and Improvement Recommendations

- [x] Audit live user flows, responsive presentation, accessibility, and operational signals
- [x] Audit code-level privacy, child-safety boundaries, and maintainability controls
- [x] Deliver a prioritized neutral improvement recommendation report with evidence and limitations

## Audit Remediation: Reliability, Accessibility, and Privacy Readability

- [x] Remove unreachable legacy automated scoring, transcription, upload, and persistence code
- [x] Replace the error fallback stack trace with a safe parent-friendly recovery experience
- [x] Improve unlock-dialog focus behavior, keyboard closing, and non-timed access to sharing controls
- [x] Add a mobile-friendly privacy summary and readable stacked collection disclosures
- [x] Add regression coverage for removed scoring logic, error recovery, dialog accessibility, and privacy readability

## Development Preview WebSocket Connection

- [x] Inspect the Vite development server and proxy HMR configuration for the preview WebSocket failure
- [x] Apply a preview-safe HMR connection fix without changing production behavior
- [x] Verify browser-console recovery and add regression coverage for the development configuration

## Active Preview Vite Client WebSocket Follow-up

- [x] Inspect the Vite client code currently served to the preview and identify why it still attempts a WebSocket connection
- [x] Apply the active-preview Vite client configuration or fallback remedy
- [x] Verify a forced fresh preview load has no Vite WebSocket error and add regression coverage

## Persistent Managed-Preview Vite WebSocket Follow-up

- [x] Inspect cache headers and managed-preview injection paths affecting existing browser sessions
- [x] Apply a cache-resilient preview remedy for the legacy Vite client connection attempt
- [x] Verify clean browser-console behavior after an existing-session-style preview load and add regression coverage

## Managed Preview Runtime Vite Error Reporting

- [x] Inspect active preview error collection to isolate the unavailable Vite HMR connection message
- [x] Add a narrow safeguard that suppresses only this known preview-runtime development message
- [x] Verify application errors remain reportable and add regression coverage for the safeguard

## Managed Preview Vite Client Socket-Close Fix
- [x] Block the unsupported `/@vite/client` module before Vite middleware serves it
- [x] Suppress only the managed-preview Vite “WebSocket closed without opened” message
- [x] Verify TypeScript, focused HMR tests, and the full regression suite

## Public Information Pages
- [x] Add a clear About Us page explaining SpeechBuddy’s purpose and parent-guided design
- [x] Add an AI Disclaimer page explaining limits, consent, privacy, and professional-support boundaries
- [x] Register both routes and link them from Parent & Help navigation
- [x] Add regression coverage for routes and non-diagnostic AI wording

## Parent API Ownership Security Fix
- [x] Scope parent profile queries to the authenticated user
- [x] Remove arbitrary user-id input from weekly activity queries
- [x] Add regression tests preventing cross-user profile and activity access
- [x] Run TypeScript, focused security tests, and the full regression suite

## AI and Legacy Voice Storage Hardening
- [x] Keep `parent.getWeeklyActivity` free of arbitrary user-id access
- [x] Add authorization and one-time consent-token regression tests
- [x] Remove legacy score/history/audio-reference code from the application schema, router, and UI
- [x] Replace parent activity counts with non-audio exercise completions
- [x] Add expiring consent tokens, strict MIME/base64 validation, and server-side rate limiting
- [x] Run TypeScript, focused security tests, and the full regression suite

## Contact Us and Founder Context
- [x] Add a public Contact Us form with name, email, subject, and message validation
- [x] Deliver Contact Us submissions through the owner notification channel for docsheraz@gmail.com
- [x] Add anti-spam rate limiting and clear success/error states without exposing server details
- [x] Update About Us with the public-health-physician origin and parent-support purpose
- [x] Add route, content, validation, and delivery regression tests

## Visual Communication Supports and Adaptive Interest Packs
- [x] Data: define picture cards, visual schedules, first/then prompts, choice boards, gestures, and seven interest packs
- [x] Frontend: add a parent-controlled Communication Supports page with large visual cards and selectable support tools
- [x] Progression: add four non-diagnostic levels from single words through conversation/story response
- [x] Persistence: save selected level and completed support items locally without recordings or scores
- [x] Navigation and analytics: register the page, add a priority navigation link, and track support/pack/level actions
- [x] Vitest: cover content counts, progression order, local keys, and non-diagnostic boundaries

## Expanded Exercise Categories
- [x] Add additional rhyming-pair rounds with varied child-friendly vocabulary
- [x] Add additional sentence-repetition prompts across easy, medium, and hard levels
- [x] Add additional tongue twisters with graduated sound and blend prompts
- [x] Add additional picture-naming cards across everyday categories
- [x] Update catalogue regression thresholds and run the complete test suite

## Exercise Motivation, Audio Models, and Picture Packs
- [x] Add round-level visual progress and category completion badges
- [x] Ensure sentence and tongue-twister model audio controls are prominent and accessible
- [x] Add Animals, Vehicles, Food, and other interest-pack filters to Picture Naming
- [x] Add regression coverage for progress, badge, audio, and picture-pack behavior

## Achievements Dashboard
- [x] Data: define a unified non-diagnostic badge catalog for streaks, exercise sets, and parent-guided milestones
- [x] Frontend: add a child-friendly achievements dashboard with earned and upcoming badges
- [x] Persistence: combine account badges with guest/local device progress without storing recordings or scores
- [x] Navigation: register `/achievements` and add it to the Progress navigation group
- [x] Vitest: cover badge calculations, locked/unlocked states, guest behavior, and safety wording

## Daily Challenge and Badge Celebrations
- [x] Data: define a date-bound rotating challenge, local completion history, and unique daily badge metadata
- [x] Dashboard: show today’s challenge, countdown/date boundary, completion state, and link to the required exercise
- [x] Exercise flow: record daily challenge completion without storing audio, transcripts, or scores
- [x] Achievements: show collected daily badges and celebrate newly unlocked badges
- [x] Accessibility and sound: respect reduced-celebration and muted-sound preferences; keep a non-animated fallback
- [x] Analytics and Vitest: cover date rotation, one-completion boundaries, badge history, and safety wording

## Evidence-Informed SpeechBuddy Improvement Roadmap

- [x] Gather and appraise research on child speech-practice apps, parent support, digital accessibility, privacy, and implementation evaluation
- [x] Map research findings to current SpeechBuddy capabilities and non-diagnostic improvement gaps
- [x] Deliver a prioritized evidence-informed improvement roadmap with citations and research limitations

## Parent-Controlled Accessibility Modes

- [x] Audit existing parent settings, reduced-motion handling, sound controls, and practice presentation patterns
- [x] Add persisted parent controls for calmer practice, reduced sound, and reduced celebration/reward display
- [x] Apply accessibility modes to key practice and unlock-celebration experiences without restricting core practice
- [x] Add regression coverage for preference persistence, accessible settings controls, and local-only behavior

## Exercise Functionality Audit and Design Improvement

- [x] Inventory all web exercise routes, catalogues, completion paths, and existing regression coverage
- [x] Verify representative exercise interactions and completion paths for every exercise category
- [x] Fix any confirmed exercise-flow defects and improve the exercise interface hierarchy, feedback, and navigation
- [x] Add or update regression coverage for all audited exercise categories and completion paths

## Consolidated User Progress Dashboard

- [x] Audit existing dashboard, exercise completion, local practice history, and guest-progress data sources
- [x] Design a non-diagnostic dashboard view for completion, practice activity, and next-step guidance
- [x] Implement dashboard summaries, category statuses, recent activity, and accessible next actions
- [x] Add regression coverage for dashboard calculations, guest behavior, and accessible progress presentation

## Dashboard Interactive Progress Charts

- [x] Audit available completion timestamps, local practice activity, and existing chart components
- [x] Design non-diagnostic completion and practice-activity chart metrics with accessible summaries
- [x] Add interactive range controls and responsive charts to the progress dashboard
- [x] Add regression coverage for chart data, range controls, and accessible chart context

## Public Content Accuracy and Privacy Domain Correction

- [x] Audit public exercise and lesson marketing claims against delivered web content
- [x] Replace unsupported promotional copy with verified exercise, lesson, and practice descriptions
- [x] Replace all incorrect getspeechbuddy.com references with speechbuddy.org in public privacy content
- [x] Add regression coverage for truthful public claims and correct privacy-policy domain references

## Parent Sound-Accuracy Guidance and Clinician Review

- [x] Audit parent practice guidance, local recording controls, and professional-support pathways
- [x] Add visible parent guidance that the app does not verify sound accuracy and repeated unconfirmed practice should pause for professional input
- [x] Add a privacy-preserving clinician-review preparation pathway without audio upload, automated scoring, or diagnostic claims
- [x] Add regression coverage for accuracy guidance, local-only boundaries, and clinician-review controls

## Parent-Authorized AI-Assisted Pronunciation Comparison

- [x] Audit the existing optional remote comparison contract, consent gate, and retained data boundaries
- [x] Define a limited AI-assisted comparison output that does not label a child correct/incorrect or make clinical decisions
- [x] Add a parent-authorized clinician-review preparation handoff for uncertain AI-assisted comparisons
- [x] Add regression coverage for explicit consent, no-retention behavior, output limitations, and safety messaging

## AI Word-Match Parent Experience

- [x] Audit current AI word-match state, session attempt data, animation patterns, and parent safety controls
- [x] Add a reduced-motion-aware processing indicator while the one-time AI word-match cue is running
- [x] Add a parent-only current-session summary of AI word-match statuses and transcriptions without persistence
- [x] Add a dismissible parent interpretation guide with SLP escalation guidance
- [x] Add regression coverage for processing state, session-only history, guide controls, and privacy boundaries

## Parent AI Word-Match Focus Words

- [x] Audit local profile persistence and current AI word-match session-summary state
- [x] Add parent-controlled local focus-word flags without persisting audio, transcription, or AI verdicts
- [x] Prioritize flagged focus words in future parent-guided local practice and provide removal controls
- [x] Add regression coverage for focus-word persistence, practice routing, parent controls, and privacy boundaries

## Parent-Authorized Sing-Along Recording and AI Lyric-Match Cue

- [x] Audit sing-along video completion, recording components, parent consent controls, and privacy boundaries
- [x] Define a limited lyric/word-match cue that never grades singing quality, pitch, rhythm, pronunciation, or ability
- [x] Add optional local sing-along recording, parent-authorized one-time AI lyric-match, and clinician-review support
- [x] Add regression coverage for consent, no-retention behavior, output limitations, and parent guidance

## Sing-Along Parent Review and Matched-Word Celebration

- [x] Audit sing-along AI cue data and current local session-summary persistence boundaries
- [x] Add parent-controlled saving of limited song-word match notes without retaining audio
- [x] Add explicit local playback before AI submission and a reduced-motion-aware expected-word-match celebration
- [x] Add regression coverage for saved-note limits, playback, celebration behavior, and privacy boundaries

## Optional Remote Pronunciation Similarity Indicator

- [x] Obtain parent authorization to change from local-only recordings to optional remote AI audio analysis
- [x] If authorized, add a clearly limited non-diagnostic similarity indicator with explicit opt-in and deletion controls
- [x] If authorized, add privacy, consent, and regression coverage for remote audio processing

## Parent-Authorized Targeted Syllable Practice Cues

- [x] Audit the one-time transcription comparison result and select a non-diagnostic syllable-cue format
- [x] Add limited syllable comparison cues and a parent-guided retry action to the opted-in comparison view
- [x] Add regression coverage for syllable cues, opt-in boundaries, and non-diagnostic labels

## Google Play App Icon

- [x] Create a BabblyBloom: Speech Friend app icon as a 512 × 512 PNG under 1 MB
- [x] Verify the icon’s dimensions and file size before delivery

## Google Play Feature Graphic

- [x] Create a BabblyBloom: Speech Friend feature graphic as a 1024 × 500 PNG or JPEG under 15 MB
- [x] Verify the feature graphic’s dimensions and file size before delivery

## 100 New Interactive Exercises
- [x] Add 25 new rhyming-pair rounds
- [x] Add 25 new sentence-repetition prompts across levels
- [x] Add 25 new graduated tongue-twister activities
- [x] Add 25 new picture-naming cards across interest categories
- [x] Update exact catalogue counts and run focused plus full tests

## 40 More Interactive Exercises
- [x] Add 10 new rhyming-pair rounds
- [x] Add 10 new sentence-repetition prompts across levels
- [x] Add 10 new graduated tongue-twister activities
- [x] Add 10 new picture-naming cards across interest categories
- [x] Update catalogue counts and run focused plus full tests

## 20 More Interactive Exercises
- [x] Add 5 new rhyming-pair rounds
- [x] Add 5 new sentence-repetition prompts across levels
- [x] Add 5 new graduated tongue-twister activities
- [x] Add 5 new picture-naming cards across interest categories
- [x] Update catalogue counts and run focused plus full tests

## Exercise Search and Category Filters
- [x] Add a local search bar for exercise titles and descriptions
- [x] Add accessible category filter controls for all four exercise sections
- [x] Add an empty state when no exercise categories match the search
- [x] Add regression coverage for search and filter UI markers

## Exercise Difficulty Filter
- [x] Add Easy, Medium, and Hard difficulty options to the exercise hub
- [x] Map each exercise section to its available difficulty levels
- [x] Combine difficulty filtering with existing search and category filters
- [x] Add regression coverage for difficulty filter accessibility and behavior markers


## Age- and Development-Stage Difficulty Recommendations
- [x] DB: No schema changes; use the existing local parent-selected age band
- [x] Backend: No backend procedure; recommendation is local-only
- [x] Frontend: Show a parent-controlled recommended difficulty on the Exercises hub with an override action
- [x] Analytics: Track when a parent applies a recommended difficulty
- [x] Vitest: Cover age-band mapping, recommendation markers, override behavior, and safety wording


## 20 More Interactive Exercises — December Expansion
- [x] Add 5 new rhyming-pair rounds
- [x] Add 5 new sentence-repetition prompts across Easy, Medium, and Hard levels
- [x] Add 5 new graduated tongue-twister activities
- [x] Add 5 new picture-naming cards across animal, transport, food, home, and school packs
- [x] Update exact catalogue counts and run focused plus full tests


## Audio Examples for New Sentence and Tongue-Twister Prompts
- [x] DB: No schema changes; audio uses browser-local speech synthesis
- [x] Backend: No backend procedure; no audio is recorded or uploaded
- [x] Frontend: Mark the 10 newly added prompts with explicit audio-example guidance beside the existing controls
- [x] Analytics: No new event needed; reuse the existing local pronunciation control
- [x] Vitest: Verify new sentence and tongue-twister prompts expose audio controls and local-only wording


## Current-Word Highlight During Audio Playback
- [x] DB: No schema changes; highlighting is transient local UI state
- [x] Backend: No backend procedure; speech remains browser-local
- [x] Frontend: Highlight the spoken word using speech-synthesis boundary events with an accessible fallback
- [x] Analytics: No new event needed; reuse the existing pronunciation control
- [x] Vitest: Verify boundary handling, current-word rendering, reset behavior, and local-only wording


## Sentence-Level Playback Progress
- [x] DB: No schema changes; sentence progress is transient local UI state
- [x] Backend: No backend procedure; speech remains browser-local
- [x] Frontend: Track sentence boundaries from speech charIndex events and show accessible progress
- [x] Analytics: No new event needed; reuse the existing pronunciation control
- [x] Vitest: Verify sentence segmentation, progress rendering, reset behavior, and local-only wording


## Active Sentence Highlight During Playback
- [x] DB: No schema changes; highlighting is transient local UI state
- [x] Backend: No backend procedure; speech remains browser-local
- [x] Frontend: Visually emphasize the active sentence while preserving word and progress indicators
- [x] Analytics: No new event needed; reuse the existing pronunciation control
- [x] Vitest: Verify active-sentence styling, accessibility state, reset behavior, and local-only wording


## 30 More Exercises per Category
- [x] Data: Add 30 new rhyming-pair rounds, sentence-repetition prompts, tongue twisters, and picture-naming cards
- [x] Frontend: Keep the existing five-item sessions, difficulty filters, interest packs, search, and local audio controls compatible
- [x] Backend: No backend changes; catalogue remains static and browser-local
- [x] Analytics: No new event needed; reuse existing exercise completion events
- [x] Vitest: Update exact catalogue counts and verify all four categories remain covered


## 20 More Interactive Exercises — December Follow-up
- [x] Data: Add 5 new rhyming rounds, sentence-repetition prompts, tongue twisters, and picture-naming cards
- [x] Frontend: Preserve existing five-item sessions, filters, interest packs, local audio, and completion tracking
- [x] Backend: No backend changes; catalogue remains static and browser-local
- [x] Analytics: No new event needed; reuse existing exercise completion events
- [x] Vitest: Update exact catalogue counts and run focused plus full tests


## Randomized Daily Practice Set
- [x] Data: Select five distinct exercises deterministically from the current calendar date
- [x] Frontend: Show the daily suggestions on the Exercises hub with category actions and a date label
- [x] Backend: No backend changes; selection and state remain local/browser-only
- [x] Analytics: Track daily-set item starts without storing child audio or scores
- [x] Vitest: Verify five-item uniqueness, same-day stability, next-day rotation, and privacy boundaries

## Daily Practice Preference Settings
- [x] Data: Define local difficulty and interest preferences with safe defaults
- [x] Frontend: Add an accessible parent settings modal on the Exercises hub
- [x] Personalization: Apply selected difficulty and picture interest preferences to the deterministic five-item set
- [x] Analytics: Track preference saves without recording child audio or scores
- [x] Vitest: Verify persistence boundaries, preference-sensitive stability, and five-item uniqueness

## Expanded Interest Packs
- [x] Data: Add child-friendly Vehicles, Food, School, and Bedtime picture cards
- [x] Frontend: Expose the expanded packs through the existing picture interest selector and daily settings
- [x] Backend: No schema or procedure changes; content remains static and local
- [x] Analytics: Reuse existing picture-pack selection events without adding child data
- [x] Vitest: Verify pack labels, content coverage, updated catalogue count, and daily filtering


## 20 More Interactive Exercises
- [x] Data: add five new rhyming rounds, five sentence-repetition prompts, five tongue twisters, and five picture-naming cards
- [x] Frontend: keep the new items in the existing exercise flows, filters, interest packs, and daily practice rotation
- [x] Analytics: reuse existing exercise-start and completion events without adding child audio or server persistence
- [x] Vitest: update exact catalogue totals and preserve daily-set stability, uniqueness, and interest-pack coverage
