# Bloom · 2027 Life Planner

A calm, offline-first, zero-build personal life OS for 2027 with a living 4-season mountain scene, interactive 3D cat sanctuary, diary & time capsule, Spotify player, health dials, finances, travel planner, notes, library, and year in dots.

## Features
- **Today:** Living 5-scene / 4-season animated mountain hero, daily habits (frequency rules, streaks, rest-day freeze), to-dos (Top 3 spotlight, sub-tasks, recurring tasks), day time-blocks, mood & energy check-in, quick water, daily affirmation, journal, and **30-second Wrap Up My Day** ritual.
- **Diary & Time Capsule:** Private writing space with photo attachments, mood/weather tags, search, `.txt` export, and wax-sealed 2027 Time Capsule letters.
- **My Cat (3D Sanctuary):** Real-time 3D cat (`Mochi`) that grows over time (`Tiny Kitten → Wise Elder`), eats daily meals, walks/dances/sings/gets sad/happy/sleeps, clicks-to-walk, unlocks cozy animated room props with XP, earns Golden Fish Treats from daily habits, meets a partner cat, and raises up to 4 baby 3D kittens. Plus a floating 3D companion that walks across on every tab switch!
- **Flow & Space:** Focus Studio (Pomodoro + Web Audio ambient soundscapes + task/goal linking + `+5 min`), Spotify (link embed + cross-page mini-player + saved library), Notes, Library (Books/Movies/Anime/Series), Travel (itinerary + packing list + budget), People (birthdays + check-ins), Content Kanban, Vision Board (IndexedDB photos), Finances (physics coin savings jar + donut chart + 6-month cashflow + payday auto-split), Health (water glass, draggable sleep dial, steps, workouts, meals/groceries), Calendar, Goals (Q1–Q4 roadmap), Year in Dots (6 lenses + PNG poster + Summit Trophy Shelf + Habit Insights), and Monthly/Weekly Review.
- **Customization & Privacy:** 7 editorial themes + custom 2-colour gradient, Sidebar Page Customizer (show/hide any module), Privacy Blur (`P`), optional 4-digit PIN lock, Print / Save PDF mode, and JSON backup/restore.

## Deploy to Vercel (2 Minutes)
1. Push or upload this folder to a GitHub repo (or drag-and-drop into Vercel).
2. In Vercel:
   - **Framework Preset:** `Other`
   - **Build Command:** *(leave empty)*
   - **Output Directory:** `.`
3. Deploy! `vercel.json`, `manifest.json`, and `sw.js` automatically enable installable offline PWA support.

## Optional: Phone ↔ Laptop Cloud Sync (Supabase)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **Settings → Cloud Sync** inside Bloom 2027 and click **`Copy 1-time SQL setup`**.
3. Paste and run it inside Supabase's **SQL Editor** (enables Row-Level Security so only your account can access your planner).
4. Copy your **Project URL** and **Anon Public Key** from Supabase → **Settings → API**, paste them into Bloom 2027, click **Save connection**, and Sign up / Sign in.

## Keyboard Shortcuts
- `Ctrl + K` — Deep global search (pages, notes, diary, goals, trips, people, library, events)
- `Alt + 1–6` — Jump to Today, Diary, My Cat, Calendar, Notes, Goals
- `Q` — Quick Capture (+ voice-to-text)
- `Z` — Fullscreen Zen Mode + guided breathing circle
- `P` — Privacy Blur (hide money amounts & journal notes)
- `Esc` — Close dialogs, Quick Capture, or Zen Mode
