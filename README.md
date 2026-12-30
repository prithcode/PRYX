# PRYX

I built PRYX to see my whole day on one screen: what I planned, how much water I have had and
whether I have worked out. It is a personal dashboard that runs in the browser. It has no account
and no server, and my data stays on my own computer.

This first version has one view, Today, made for desktop and laptop screens from 1024px wide.

## Setup

I use Node 22.

```bash
npm install
```

```bash
npm run dev
```

Vite prints the address to open, normally `http://localhost:5173`. To run the production build:

```bash
npm run build
```

```bash
npm run preview
```

The browser keeps separate data for each address, so the dev server and the preview do not share it.

## Features

**Overview.** The weekday, a very large date, the local time, a greeting, a completion ring, my next
timed task, the day of the year and a year progress bar that knows about leap years. Completion is an
equal average of Plans, Water and Workout. Plans is left out on a day without tasks.

**The Day So Far.** Three small rings for Plans, Water and Workout.

**Water.** A bottle that fills up, a bottle count and the total in ml and litres. I can add, remove
and undo the last addition. The goal starts at 8 bottles of 500 ml, and I can change the number of
bottles. It is a tracking target, not health advice.

**Workout.** A year of days in the style of the GitHub contribution graph. I log or undo today's
workout, and see my current streak, longest streak and this week's count against a weekly goal.
Hovering over, focusing or clicking a day shows its date and status. Weeks start on Monday, and a
day I have not logged yet does not break my streak until it ends.

**Today's Plan.** Quick add, inline edit, complete, and delete with a ten second undo. Tasks sit in
Morning, Afternoon and Evening. A time puts the task in the matching section. I reorder tasks by
dragging the handle, or by focusing it and pressing the up and down arrow keys. Unfinished tasks stay
on their own date.

At midnight PRYX moves to the new day without a refresh.

## Design decisions

- **Colour.** I used the Ocean Threads palette: Dark Blue `#2B4560`, Midnight Blue `#2F6D80`, Tiffany
  Blue `#6AA4B0` and Ivory `#E1E7E0`. The page and cards use deeper navies made from the Dark Blue,
  because small Tiffany text is hard to read on the Dark Blue itself.
- **Green means one thing.** `#4CC38A` marks a completed workout day and nothing else. Those days also
  carry a check mark, so I never depend on colour alone.
- **Type.** Sofia Sans Extra Condensed for the date and big numbers, Schibsted Grotesk for text and
  JetBrains Mono for labels. The fonts ship with the app, so it makes no outside requests.
- **Timed tasks stay in their section.** I cannot drag a 7:00 AM task into Evening. I edit its time
  instead, so the section and the time never disagree.
- **Undo and Remove for water are different.** Remove takes one off whenever there is one. Undo only
  works while my last change was an addition.
- **The plan scrolls inside its card.** A long list does not push the rest of the dashboard down.
- **Motion.** Animations are switched off when the system asks for reduced motion.

## Architecture

React, TypeScript and Vite, with CSS Modules, CSS variables and Lucide icons. There is no state library.

| Folder | What it holds |
| --- | --- |
| `src/lib` | Local date helpers and the clock |
| `src/planner` | Data types, pure update functions, calculations and the store |
| `src/storage` | The storage interface, the localStorage version and the schema checks |
| `src/components` | Shared pieces: card, ring and goal stepper |
| `src/widgets` | The five widgets |
| `src/app` | The page frame, the list of views and the Today grid |

Adding a view takes one entry in `src/app/views.ts`, which feeds both the navigation and the routing.
Adding a widget takes one entry in `src/widgets/registry.ts` and a place in the grid in
`src/app/TodayView.module.css`.

The clock reads the time every second, and again when the tab gets focus or becomes visible. I chose
that over one long timer to midnight because it stays right after the computer sleeps.

## Data storage

Everything is in `localStorage` under `pryx:data`:

```json
{
  "version": 1,
  "goals": [{ "from": "2027-01-04", "waterBottles": 8, "bottleMl": 500, "weeklyWorkouts": 4 }],
  "days": {
    "2027-01-04": {
      "tasks": [{ "id": "…", "title": "Gym", "time": "07:00", "section": "morning", "done": true }],
      "water": { "bottles": 5, "canUndo": true },
      "workout": true
    }
  }
}
```

- Days are keyed by my local date, never by UTC.
- Goals have a start date. Changing one today does not change the progress of earlier days.
- Earlier days are never deleted.
- If saved data is damaged, PRYX copies the original to a `pryx:backup:…` key, keeps every record it
  can still read and tells me. If it cannot make the copy, it does not overwrite the original.
- The app only talks to the `PlannerStorage` interface in `src/storage/storage.ts`, so I can replace
  `localStorage` later.

Clearing the browser's site data deletes everything, and there is no export yet.

## Testing

```bash
npm run typecheck
```

```bash
npm test
```

The browser tests need Chromium once:

```bash
npx playwright install chromium
```

```bash
npm run test:e2e
```

`npm run check` runs the type check, the build and both test suites.

The unit tests cover dates, planner logic and storage. The Playwright tests use the production build
and cover tasks, water, workouts, saving, keyboard use and layout from 1024px to 1920px. With a mocked
clock they also cross midnight, a month end, New Year, February 29 and both daylight saving changes.
Every browser test fails if the console shows an error or a warning.

I have only tested PRYX in Chromium.

## Roadmap

None of this exists yet.

1. **Mobile version**, with a single column layout and touch reordering. Dragging uses the browser's
   mouse drag and drop today, which touch screens do not support.
2. **Export and import** of my data.
3. **Calendar**, to look at and plan other days.
4. **Settings**, including bottle size.
5. **Notes** and **Maps**.
