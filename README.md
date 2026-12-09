# Ticket Tracker

A small app to follow Mantis tickets: estimates, daily time logs, and how much time is left or saved.

**To use it:** open `ticket-tracker.html` in your browser. There is nothing to install.
(Everything works in any modern browser. _Auto-save to a file_ needs Chrome or Edge.)
Your data stays in the browser. Use the backup button at the top to export it or link an auto-save file.

## Folders

```
ticket-tracker.html      the page: every button, table and dialog
ticket-tracker.json      an example / backup of the data

css/
  base.css               used everywhere: top bar, icons, buttons, cards, menus
  home-page.css          "Working on" and the topic cards
  topic-page.css         toolbar, status chips, tickets table, drag and drop
  timesheet.css          the timesheet grid
  dialogs.css            pop-up windows

js/
  setup/                 fixed values (statuses, defaults, storage names)
  helpers/               small tools: numbers, dates, text, Mantis and Jira links, tags, files
  data/                  the data itself: maths, cleaning, saving, app memory, recycle bin
  shared-ui/             pieces used on every page: icons, menus, questions,
                         status label + menu, cards, toast + undo, shortcuts
  backup/                auto-save file, restoring, and the backup button in the top bar
  dialogs/               the windows: topic, ticket, log time, recycle bin, search everything
  home-page/             the home page: summary, "Working on", topic cards
  topic-page/            the page of one topic with its tickets
  timesheet/             the timesheet page: one week of logged time (read only)
  import-export/         import a file, copy summary, CSV, Report
  start-app.js           runs last: shows the right page
```

## Three rules

1. **Each file does one thing.** It starts with a comment that explains that thing.
2. **The files load in a fixed order.** The order is the list of `<script>` tags at the bottom of `ticket-tracker.html`. A file can only use things from files above it, so a new file goes where it belongs in that list.
3. **The buttons are connected at the bottom of each file,** under `Connect the buttons`.

## Where do I change…?

| I want to change…                          | Look in                                              |
| ------------------------------------------ | ---------------------------------------------------- |
| the statuses, or the default rate / link   | `js/setup/settings.js`                               |
| the Settings window (full day target)      | `js/dialogs/settings-dialog.js`                      |
| orange / red day totals                    | `js/shared-ui/day-target.js`                         |
| how Jira keys and links work               | `js/helpers/jira.js`                                 |
| when two tickets count as "the same"       | `isSameWork` in `js/data/ticket-math.js`             |
| how Rest, Saved or the totals are counted  | `js/data/ticket-math.js`                             |
| what the data looks like                   | `js/data/app-state.js` (top comment)                 |
| a column or a button in the table          | `js/topic-page/table-rows.js`                        |
| what a table button or a row's ⋯ menu does | `js/topic-page/ticket-buttons.js`                    |
| the summary cards or the status chips      | `js/topic-page/topic-page.js`                        |
| the ⋯ menu at the top of a topic           | `js/topic-page/topic-header.js`                      |
| what clicking a row does                   | `js/topic-page/ticket-buttons.js`                    |
| "Working on" on the home page              | `js/home-page/working-on.js`                         |
| a topic card or its ⋯ menu                 | `js/home-page/`                                      |
| the add / edit ticket window               | `js/dialogs/ticket-dialog.js`                        |
| the log time window (quick amounts…)       | `js/dialogs/log-dialog.js`                           |
| the new topic / topic settings window      | `js/dialogs/topic-dialog.js`                         |
| the status label and its menu              | `js/shared-ui/ticket-bits.js`                        |
| an icon                                    | `js/shared-ui/icons.js`                              |
| keyboard shortcuts                         | `js/shared-ui/keyboard-shortcuts.js`                 |
| the − / + number boxes (steps of 0.1, 0.5) | `js/shared-ui/number-steppers.js`                    |
| folding "Working on" (and other prefs)     | `js/data/storage.js` (preferences)                   |
| tags (colours, cleaning)                   | `js/helpers/tags.js`                                 |
| the timesheet page (read only)             | `js/timesheet/timesheet-page.js`                     |
| search everything (Ctrl+K)                 | `js/dialogs/search-dialog.js`                        |
| the recycle bin                            | `js/data/recycle-bin.js`, `js/dialogs/bin-dialog.js` |
| the backup button                          | `js/backup/backup-status.js`                         |
| restoring from the auto-save file / a file | `js/backup/restore.js`                               |
| Copy summary or CSV                        | `js/import-export/reports.js`                        |
| the Report window (days + MD, by month)    | `js/import-export/report-export.js`                  |
| colours and sizes                          | `css/`                                               |

## Keyboard

- **Ctrl+K**: search all tickets, everywhere (Enter opens, Ctrl+Enter logs time)
- **T**: the timesheet (read only; **Add log** to log time)
- **N**: new ticket (on a topic page) or new topic (on the home page)
- **/**: search (on a topic page). **Esc** clears the search
- **Ctrl+Z**: undo the last change
- **Alt+↑ / ↓**: move a ticket up or down
- **↑ / ↓** in a number box: 0.1 more / less (log time), 0.5 more / less (estimate)
- In menus: **↑ / ↓** to move, **Enter** to pick, **Esc** to close

## Words used in the code

- **topic**: a group of tickets (one card on the home page)
- **ticket**: one Mantis ticket. `ticket.ticket` is its title, `ticket.dev` is your estimate in days, `ticket.jira` its Jira key (only used for the link)
- **log**: time spent on a ticket on one day. `log.md` is in Mantis Days
- **rate**: how many Mantis Days one of your days is worth (for example 0.8)
- **tags**: short words on a ticket (`ticket.tags`, like `["bug"]`)
- **trash**: the recycle bin (`appData.trash`): deleted tickets and topics, until you empty it
- **settings**: app-wide settings (`appData.settings.dayTarget` = a full day in Mantis Days)
- **savedAt**: when the data was last saved, to tell whether the auto-save file is newer than the browser
- **currentPage**: `"home"`, `"topic"` or `"timesheet"`
- **openTopic**: the topic whose page is open (`null` on the other pages)
- **draw…()**: draws part of the page again from the data
- **redrawPage()**: draws the page you are on again, after a change
