# SpeechBuddy Product Requirements

SpeechBuddy is a parent-guided, child-friendly speech practice web app. The exercise library must remain usable for guests, preserve the existing four activity types, and keep exercise preferences and guest progress local to the device unless an existing authenticated progress flow explicitly applies.

## Current exercise-library requirements

- `/exercises` provides Rhyming Pairs, Sentence Repetition, Tongue Twisters, and Picture Naming.
- The library should remain easy to browse with search, category filters, difficulty filters, and short five-item practice sessions.
- A deterministic daily practice set shows five unique suggestions, remains stable for the calendar day, and changes on the next day.
- Parent-selected difficulty and picture-interest preferences are stored locally per child or guest scope and must not become a developmental assessment.
- Interest packs include Vehicles (stored as the existing `Transport` category), Food, School, and Bedtime.
- New catalogue entries should be child-friendly, accessible, and compatible with the existing pronunciation model controls.
- Adding exercises must not introduce child-audio upload, diagnostic scoring, or new server persistence.

## This change

Add exactly 20 new catalogue entries: five rhyming rounds, five sentence-repetition prompts, five tongue twisters, and five picture-naming cards. Preserve all existing exercise behavior and expand regression coverage for the new exact totals.
