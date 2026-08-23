# Development Preview HMR Verification

On 23 August 2026, the active development preview HTML was checked after restarting the server. The transformed entry page contains no `/@vite/client` script and continues to load the application entry module. A cache-busting browser load of `/?from_webdev=1&hmr_verify=2` rendered the SpeechBuddy home page successfully. The next verification step is a browser-console check for the former Vite WebSocket error.

The service worker was then advanced to `speechbuddy-practice-v2`, which clears prior SpeechBuddy cache versions and always uses the network for navigation pages, Vite modules, and preview-debug assets. After restarting the preview, an ordinary `/?from_webdev=1` browser load rendered successfully with an empty console. This verifies the existing-session-style preview load no longer emits the Vite WebSocket error.
