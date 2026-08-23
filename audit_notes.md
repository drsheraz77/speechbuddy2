# Neutral Audit Working Notes

## Live-flow observations

- The public homepage loads at `https://speechbuddy.org` and presents guest access, a local-practice setup call to action, activity navigation, privacy access, and a support action.
- The homepage call to action labelled **Set Up Local Practice** currently points to `/voice`. That route renders the local practice prerequisite screen and then directs the parent to `/parent-practice`; the link therefore reaches the intended setup flow indirectly, but adds an unnecessary detour.
- The public practice prerequisite state gives a clear explanation and a single parent-setup action. This is an appropriate safety gate for parent-configured local practice.
- The representative full-page review shows a consistent, cheerful card-and-gradient UI with readable parent setup, privacy, lessons, exercise, dashboard, and pricing screens. The palette and emoji treatment are lively but visually dense, and the product identity relies largely on generic emoji and gradients rather than a distinct SpeechBuddy visual system.
