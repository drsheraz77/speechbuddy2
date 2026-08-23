# Development Preview HMR Verification

On 23 August 2026, the active development preview HTML was checked after restarting the server. The transformed entry page contains no `/@vite/client` script and continues to load the application entry module. A cache-busting browser load of `/?from_webdev=1&hmr_verify=2` rendered the SpeechBuddy home page successfully. The next verification step is a browser-console check for the former Vite WebSocket error.
