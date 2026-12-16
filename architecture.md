# SpeechBuddy Architecture

SpeechBuddy is a React 19 and TypeScript single-page web app served by the existing Express/Vite development runtime. Wouter owns client routes, Tailwind provides the visual system, Framer Motion supplies lightweight transitions, and the existing tRPC/Drizzle/auth stack remains available for features that already use it.

The `/exercises` hub keeps the four exercise catalogues in `client/src/pages/Exercises.tsx`. Each catalogue is an in-memory, typed array consumed by the existing five-item session components. Search, category, difficulty, picture-pack, and daily-practice selection reuse those arrays rather than introducing a second data source. The daily set uses deterministic date-and-preference seeding and local storage for parent preferences.

This catalogue expansion is intentionally frontend-only: no schema, API, audio upload, AI scoring, or server persistence changes are required. Regression coverage lives in `server/exercise-catalogue.test.ts`, and the managed Webdev process runs `pnpm dev` on port 3000.
