# Changelog

I write down what changes in PRYX here.

## 0.1.0

My first working version, with one view: Today.

### Added

- An overview with the date, local time, greeting, completion ring, next task and year progress.
- Today's Plan, with quick add, edit, complete, delete with undo, optional times, three parts of the
  day, and reordering by drag or keyboard.
- Water tracking with a filling bottle, add, remove, undo and a goal I can change.
- Workout tracking with a year grid, streaks, a weekly count and a weekly goal I can change.
- The Day So Far, with rings for Plans, Water and Workout.
- A move to the new day at midnight without a refresh, and a check when I come back to the tab.
- Saving in the browser with a versioned format, and a backup copy when saved data is damaged.
- Unit tests and Playwright tests, including a mocked clock for the difficult dates.

### Known limits

- I designed it for screens from 1024px wide. There is no mobile layout.
- Data lives in one browser, with no sync or export.
