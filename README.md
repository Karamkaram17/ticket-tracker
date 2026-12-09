# Ticket Tracker

A small app to follow Mantis tickets: estimates, daily time logs, and how much time is left or saved.

**To use it:** open `ticket-tracker.html` in your browser. There is nothing to install.
(Everything works in any modern browser. *Auto-save to a file* needs Chrome or Edge.)
Your data stays in the browser. Use the backup button at the top to export it or link an auto-save file.

## Folders

```
ticket-tracker.html      the page: every button, table and dialog
ticket-tracker.json      an example / backup of the data

css/
  base.css               used everywhere: top bar, icons, buttons, cards, menus
  home-page.css          "Working on" and the topic cards
  topic-page.css         toolbar, status chips, tickets table, drag and drop
  dialogs.css            pop-up windows

js/
  setup/                 fixed values (statuses, defaults, storage names)
  helpers/               small tools: numbers, dates, text, Mantis and Jira links, files
  data/                  the data itself: maths, cleaning, saving, app memory
  shared-ui/             pieces used on both pages: icons, menus, questions,
                         status label + menu, cards, toast + undo, shortcuts
  backup/                auto-save file and the backup button in the top bar
  dialogs/               the forms: topic, ticket, log time
  home-page/             the home page: summary, "Working on", topic cards
  topic-page/            the page of one topic with its tickets
  import-export/         import a file, copy summary, CSV
  start-app.js           runs last: shows the right page
```

## Three rules

1. **Each file does one thing.** It starts with a comment that explains that thing.
2. **The files load in a fixed order.** The order is the list of `<script>` tags at the bottom of `ticket-tracker.html`. A file can only use things from files above it, so a new file goes where it belongs in that list.
3. **The buttons are connected at the bottom of each file,** under `Connect the buttons`.

## Where do I change…?

| I want to change…                          | Look in                               |
| ------------------------------------------ | ------------------------------------- |
| the statuses, or the default rate / link   | `js/setup/settings.js`                |
| how Jira keys and links work               | `js/helpers/jira.js`                  |
| when two tickets count as "the same"       | `isSameWork` in `js/data/ticket-math.js` |
| how Rest, Saved or the totals are counted  | `js/data/ticket-math.js`              |
| what the data looks like                   | `js/data/app-state.js` (top comment)  |
| a column or a button in the table          | `js/topic-page/table-rows.js`         |
| what a table button or a row's ⋯ menu does | `js/topic-page/ticket-buttons.js`     |
| the summary cards or the status chips      | `js/topic-page/topic-page.js`         |
| the ⋯ menu at the top of a topic           | `js/topic-page/topic-header.js`       |
| what clicking a row does                   | `js/topic-page/ticket-buttons.js`     |
| "Working on" on the home page              | `js/home-page/working-on.js`          |
| a topic card or its ⋯ menu                 | `js/home-page/`                       |
| the add / edit ticket window               | `js/dialogs/ticket-dialog.js`         |
| the log time window (quick amounts…)       | `js/dialogs/log-dialog.js`            |
| the new topic / topic settings window      | `js/dialogs/topic-dialog.js`          |
| the status label and its menu              | `js/shared-ui/ticket-bits.js`         |
| an icon                                    | `js/shared-ui/icons.js`               |
| keyboard shortcuts                         | `js/shared-ui/keyboard-shortcuts.js`  |
| the − / + number boxes (steps of 0.1, 0.5) | `js/shared-ui/number-steppers.js`     |
| folding "Working on" (and other prefs)     | `js/data/storage.js` (preferences)    |
| the backup button                          | `js/backup/backup-status.js`          |
| Copy summary or CSV                        | `js/import-export/reports.js`         |
| the Report window (days + MD, by month)    | `js/import-export/report-export.js`   |
| colours and sizes                          | `css/`                                |

## Keyboard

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
- **openTopic**: the topic whose page is open (`null` on the home page)
- **draw…()**: draws part of the page again from the data
- **redrawPage()**: draws the page you are on again, after a change
