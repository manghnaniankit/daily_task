# Healthcare Habit Reminder View

Minimal React + Vite view for daily health habit streaks, reminder preferences, and privacy masking.

## Component Tree

```mermaid
flowchart TD
    A[HabitsView] --> B[Preferences Panel]
    B --> C[ToggleSwitch - Enable reminders]
    B --> D[Time Input]
    B --> E[ToggleSwitch - Privacy mode]
    A --> F[StatusMessage - loading / empty / error]
    A --> G[HabitCard]
    G --> H[StreakBadge]
```

## State Ownership

| State | Owner | Why |
|---|---|---|
| `habits` | `HabitsView` | Fetched once on mount and updated when a habit is marked done (`streak + 1`, `doneToday: true`). |
| `status` (`loading` \| `error` \| `ready`) | `HabitsView` | Controls whether `StatusMessage` or the `HabitCard` list is rendered. |
| `preferences` (`remindersOn`, `privacyMode`, `reminderTime`) | `HabitsView` | Lifted to `HabitsView` because both the preferences panel (`ToggleSwitch` + time input) and `HabitCard` (privacy masking) need it. |

Child components (`HabitCard`, `StreakBadge`, `ToggleSwitch`, `StatusMessage`) are controlled via props and callbacks only.

## Assumptions

- Data comes from `src/mockApi.js` (`fetchHabits()`), which resolves after ~1 second.
- Everything is stored in React memory only (no backend, no `localStorage`, no real health data).
- Clicking **Mark done today** increments `streak` by `1` and disables the button for that session.
- **Privacy mode** masks habit names as `Habit 1`, `Habit 2`, etc.

## Failure Case

When `?mock=error` is in the URL, `fetchHabits()` rejects after 1 second. `HabitsView` catches the rejection, sets `status` to `"error"`, and renders `StatusMessage` with an error message and a **Retry** button. The app does not crash, and clicking **Retry** calls `loadHabits()` again.

## How I Tested

### Production Build (`npm run build`)

```text
> habit-reminder-view@1.0.0 build
> vite build

vite v5.4.21 building for production...
transforming (1) index.htmltransforming (26) node_modules/react-dom/index.js✓ 36 modules transformed.
rendering chunks (1)...computing gzip size (0)...computing gzip size (1)...computing gzip size (2)...computing gzip size (3)...dist/index.html                   0.40 kB │ gzip:  0.27 kB
dist/assets/index-DzOlGvh1.css    1.65 kB │ gzip:  0.69 kB
dist/assets/index-MeWxd3xs.js   145.81 kB │ gzip: 47.00 kB
✓ built in 362ms
```

### Manual Browser Checks

*(Browser UI was not opened in this environment; run `npm run dev` and fill in the Result column below. Screenshots of each state go in `day-5/task-1/screenshots/`.)*

| Test Case | Steps | Expected | Result |
|---|---|---|---|
| Normal load | Open `/` | Shows loading for ~1s, then 3 habits with streaks | _Pending_ |
| Empty state | Open `/?mock=empty` | Shows loading for ~1s, then friendly empty message | _Pending_ |
| Error + Retry | Open `/?mock=error`, click Retry | Shows error message without crashing; Retry re-fetches | _Pending_ |
| Privacy mode | Toggle "Privacy mode" on/off | Habit names switch to `Habit 1`, `Habit 2`, `Habit 3` | _Pending_ |
| Mark habit done | Click "Mark done today" | Streak increases by 1 and button becomes disabled | _Pending_ |
| Toggle reminders | Toggle "Enable reminders" off/on | Time input disables when off, enables when on | _Pending_ |
