# Evidence-Informed Improvement Roadmap for SpeechBuddy

**Prepared:** 23 August 2026  
**Purpose:** To identify product improvements supported by relevant research and authoritative child-digital-safety guidance. This is a design and implementation roadmap, not a clinical protocol, diagnosis, or claim that the app improves an individual child’s speech or language.

## Bottom line

SpeechBuddy already has a sound foundation for a child-focused practice tool: parents select targets, recordings stay local by default, parents—not the app—mark attempts, practice sessions have a defined stopping point, optional remote comparison is explicitly separated from clinical assessment, and deletion controls are visible. The strongest next step is **not more automated scoring**. It is to make supported practice more structured for caregivers, less dependent on streak pressure, more accessible for diverse learners, and demonstrably safe and usable through a small co-design and feasibility programme.

> **Recommended product boundary:** SpeechBuddy should remain a parent-supported practice companion. It can organize practice, model words, support replay, and help caregivers document what happened. It should not determine accuracy, diagnose a communication condition, prescribe dosage, or claim therapeutic outcomes without a separately governed clinical validation programme.

## Prioritized roadmap

| Priority | Improvement | Evidence rationale | Practical SpeechBuddy change | What to avoid |
|---|---|---|---|---|
| **P1** | **Create a caregiver coaching path.** | Parent involvement can support expressive-language practice, but implementation depends on clear roles, practical support, and realistic routines. [2] [3] [4] | Add short, optional parent modules before a target session: “model once,” “wait,” “accept effort,” “choose a parent mark,” and “stop while it is still positive.” Pair each with a 20–40 second accessible demonstration and a one-sentence purpose. | Do not present the modules as treatment instructions or imply that parents must deliver therapy correctly. |
| **P1** | **Replace loss-oriented streak pressure with flexible practice plans.** | Youth digital-safety guidance recommends avoiding engagement mechanisms that create unnecessary return pressure, including contingent streak rewards. [7] | Keep participation celebrations optional, but add a parent-selected weekly plan such as “choose any 2 practice moments this week.” Show restorative messages after missed days and allow streak visibility to be turned off. | Do not tie access to core practice, family approval, or a child’s status to daily return behavior. |
| **P1** | **Run a privacy and third-party data inventory.** | Reviews of child-focused apps have found frequent data sharing and weak privacy/security practices when evaluated. Guidance recommends privacy-by-default, minimization, and clear retention limits. [6] [7] [8] | Publish a technical inventory covering analytics events, cookies, service providers, YouTube embeds, payment handoffs, and the optional comparison route. Add a parent-facing third-party-media choice before YouTube loads and make analytics opt-out or consent decisions explicit. | Do not add third-party trackers, ad personalization, precise location, social connections, or biometric retention for engagement purposes. |
| **P1** | **Evaluate feasibility before expanding claims or AI features.** | Digital speech-tool reviews describe promise and engagement benefits, but also heterogeneous designs, usability limits, and unresolved speech-recognition limitations. [5] [9] | Conduct a small, consented usability and feasibility study with parents and speech-language professionals. Measure completion, dropout, caregiver burden, clarity of consent, technical failures, and perceived usefulness—not child diagnosis or automatic clinical effectiveness. | Do not market engagement data, streak completion, or a transcription similarity cue as evidence of clinical benefit. |
| **P2** | **Add parent-configurable practice structure rather than app-determined scoring.** | Motor-learning principles can inform practice design, but direct evidence in impaired speech populations remains limited and interactions among principles are complex. [1] | Let a parent or clinician choose a simple practice format: “one sound at a time,” “mix words,” or “everyday phrases.” Offer a gentle, optional set of 3–5 attempts with a visible pause/finish action and a “change activity” option. | Do not hard-code a clinical repetition target, infer mastery, or automatically fade feedback based on a machine estimate. |
| **P2** | **Build a routines-based micro-practice library.** | Family-centred evidence emphasizes practice embedded in daily routines and caregiver role clarity. [2] [4] | Add parent-authored or clinician-reviewed cards for play, meals, getting dressed, and reading. Each card should include one target word set, an example prompt, a “stop after a few tries” reminder, and an offline option. | Do not issue intrusive reminders or create a daily compliance score. |
| **P2** | **Strengthen cognitive and sensory accessibility.** | Child-facing interaction research supports age-appropriate, understandable, co-use-oriented design; youth guidance calls for human-centred evaluation across varied needs and contexts. [7] [10] | Add a “calmer practice” setting that reduces decoration, hides streaks and rewards, minimizes sound, uses one instruction per screen, and lets a parent select text-plus-audio or picture-first prompts. Test keyboard navigation, switch access, screen-reader names, contrast, and reduced-motion behavior across primary flows. | Do not assume a single visual style, reward pattern, or audio cue suits every child. |
| **P2** | **Improve recording readiness and recovery.** | Home-based digital practice can be disrupted by device, environment, and caregiver participation barriers. [4] [5] | Add a parent-facing 15-second “recording check” before the first session: quiet-place reminder, microphone test, playback test, and clear fallback to no-recording practice. Improve permission failure text with device-specific steps and preserve a practice-without-recording route. | Do not make microphone access a condition of using core practice activities. |
| **P3** | **Make progress summaries less score-like and more actionable.** | Caregivers value knowledge and empowerment, while evidence does not support treating app-generated indicators as clinical outcomes. [3] [4] | Reframe charts around “what we practised,” “what felt easier,” “what to try next,” and “questions for the speech-language professional.” Let parents add a short optional reflection after a session. | Do not rank children, compare them with peers, or convert local parent marks into an implied ability score. |
| **P3** | **Use a co-design panel for continuing improvement.** | Youth-safety guidance recommends involving young people, caregivers, experts, and varied user groups throughout the product lifecycle. [7] | Establish a small compensated parent, SLP, and accessibility-advisor panel. Review new features with a child-safety checklist before release and publish a short “what changed and why” note. | Do not treat a one-time usability test as sufficient validation for all future features. |

## How the research maps to the current app

The current local practice flow already aligns with several high-value safeguards. A parent chooses targets and session length, reviews recordings, and applies local outcome marks; recordings are browser-local by default and are deleted after seven days. The current remote comparison is explicit, one-time, opt-in, non-persistent, and labelled as a limited practice cue rather than a diagnosis. These are appropriate foundations for the privacy-by-default and caregiver-mediated approach described in the reviewed sources. [6] [7]

The main design tension is the existing engagement model. Stars, badges, daily practice, and advanced-vocabulary unlocks can make practice feel welcoming, but a daily streak can also create avoidable pressure. The evidence does **not** require removing all positive celebration. Instead, it supports shifting the centre of gravity from return-based rewards to flexible, parent-governed participation and comfortable stopping points. A child should be able to pause, miss days, or change an activity without losing access to core practice or receiving a negative signal. [7]

The current session length selector and explicit “no countdown clock” are helpful. The next iteration should give caregivers small, clear choices about **how** to practise—blocked, varied, routine-based, or calm mode—while maintaining the present non-diagnostic boundary. The motor-learning literature is useful for generating hypotheses about variation and feedback; it is not enough to encode a one-size-fits-all treatment regimen. [1]

## Recommended implementation sequence

| Release window | Focus | Deliverable | Success indicators |
|---|---|---|---|
| **Next release** | Caregiver support and low-pressure engagement | Caregiver coaching cards, weekly flexible plan, streak-visibility setting, and a recording-readiness check | Parents can start a session without a recording, can choose a plan without daily pressure, and can describe their role after onboarding. |
| **Following release** | Privacy and accessibility | Third-party data inventory, YouTube consent step, calmer-practice setting, assistive-technology regression checks, and improved permission recovery | No new child data collection; primary practice flows complete with keyboard and reduced motion; consent is understandable in parent testing. |
| **Pilot before broader AI expansion** | Evaluation and governance | Feasibility protocol, co-design panel, SLP review of caregiver content, and pre-specified safety metrics | Evidence of usability, acceptable caregiver burden, clear privacy comprehension, and no unsupported clinical claims. |

## Evaluation measures that fit the app’s boundary

Measure **product safety and usability** first. Appropriate measures include whether a parent understands local versus optional remote processing, whether they can delete a recording, whether a child can complete a calm-mode activity, whether a caregiver can stop a session without frustration, and whether the optional comparison copy is understood as non-diagnostic. Track consented, aggregated technical metrics only after confirming the data inventory and retention policy.

Clinical-effectiveness claims require a separate study design, professional governance, appropriate outcome measures, and clear inclusion criteria. Until then, describe the app as supporting parent-led practice and accessibility—not as treating, diagnosing, or improving a child’s speech or language.

## Evidence limitations

The reviewed literature includes systematic reviews, scoping reviews, guidance, and foundational motor-learning work; it is not a single, validated prescription for this app or for every speech or language profile. Evidence for digital speech interventions is heterogeneous, parent-implemented outcomes differ across language domains and populations, and motor-learning conclusions should be applied conservatively to paediatric speech practice. The recommendations therefore prioritize **reversible, parent-controlled, local-first design changes** and prospective evaluation over algorithmic judgement or broad clinical claims. [1] [2] [3] [5]

## References

[1]: Maas E, Robin DA, Austermann Hula SN, et al. (2008). *Principles of motor learning in treatment of motor speech disorders*. American Journal of Speech-Language Pathology, 17(3), 277–298. PMID: 18663111. https://pubmed.ncbi.nlm.nih.gov/18663111/

[2]: Pritchard K, et al. (2024). *How speech and language therapists and parents work together in the therapeutic process for children with speech sound disorder: A scoping review*. International Journal of Language & Communication Disorders. https://pmc.ncbi.nlm.nih.gov/articles/PMC11606383/

[3]: Heidlage JK, et al. (2020). *The effects of parent-implemented language interventions on child linguistic outcomes: A meta-analysis*. Early Childhood Research Quarterly. https://doi.org/10.1016/j.ecresq.2018.12.006

[4]: DiFabio D, et al. (2023). *Barriers and facilitators to paediatric caregivers’ participation in virtual speech, language, and hearing services: A scoping review*. Digital Health. https://doi.org/10.1177/20552076231216684

[5]: Attwell GA, et al. (2022). *A systematic review of online speech therapy systems for intervention in childhood speech communication disorders*. Sensors, 22(24), 9713. https://doi.org/10.3390/s22249713

[6]: Jibb L, Amoako E, Heisey M, Ren L, Grundy Q. (2022). *Data handling practices and commercial features of apps related to children: a scoping review of content analyses*. Archives of Disease in Childhood, 107(7), 665–671. https://adc.bmj.com/content/107/7/665

[7]: National Telecommunications and Information Administration. (2024). *Industry’s Role in Promoting Kids’ Online Health, Safety, and Privacy: Recommended Practices for Industry*. https://www.ntia.gov/report/2024/kids-online-health-and-safety/online-health-and-safety-for-children-and-youth/taskforce-guidance/recommended-practices-for-industry

[8]: Federal Trade Commission. (2024). *Mobile Health App Developers: FTC Best Practices*. https://www.ftc.gov/business-guidance/resources/mobile-health-app-developers-ftc-best-practices

[9]: Saeedi S, et al. (2022). *Application of Digital Games for Speech Therapy in Children: A Systematic Review of Features and Challenges*. Journal of Healthcare Engineering. https://doi.org/10.1155/2022/4814945

[10]: Du Y, Tekinbas KS. (2020). *Bridging the gap in mobile interaction design for children with disabilities: Perspectives from a pediatric speech language pathologist*. International Journal of Child-Computer Interaction. https://doi.org/10.1016/j.ijcci.2019.100152
