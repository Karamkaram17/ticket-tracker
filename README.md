# Ticket Tracker

A small app to follow Mantis tickets: estimates, daily time logs, and how much time is left or saved.

**To use it:** open `ticket-tracker.html` in your browser. There is nothing to install.
(Everything works in any modern browser. *Auto-save to a file* needs Chrome or Edge.)
Your data stays in the browser. Use *Export all* or *Auto-save to a file…* to keep a copy on disk.

## Folders

```
ticket-tracker.html      the page: every button, table and dialog
ticket-tracker.json      an example / backup of the data

css/
  base.css               used everywhere: summary cards, icon buttons
  home-page.css          topic cards
  topic-page.css         tickets table, row colours, drag and drop
  dialogs.css            pop-up windows

js/
  setup/                 fixed values (statuses, defaults, storage names)
  helpers/               small tools: numbers, dates, text, Mantis links, files
  data/                  the data itself: maths, cleaning, saving, app memory
  shared-ui/             pieces used on both pages: theme, cards, toast + undo, dialogs
  backup/                auto-save file and the "last backup" bar
  home-page/             the home page with all topics
  topic-page/            the page of one topic with its tickets
  import-export/         import a file, copy summary, CSV
  start-app.js           runs last: shows the right page
```

## Three rules

1. **Each file does one thing.** It starts with a comment that explains that thing.
2. **The files load in a fixed order.** The order is the list of `<script>` tags at the bottom of `ticket-tracker.html`. A file can only use things from files above it, so a new file goes where it belongs in that list.
3. **The buttons are connected at the bottom of each file,** under `Connect the buttons`.

## Where do I change…?

| I want to change…                        | Look in                              |
| ---------------------------------------- | ------------------------------------ |
| the statuses, or the default rate / link | `js/setup/settings.js`               |
| how Rest, Saved or the totals are counted | `js/data/ticket-math.js`             |
| what the data looks like                 | `js/data/app-state.js` (top comment) |
| a column or a button in the table        | `js/topic-page/table-rows.js`        |
| what a table button does                 | `js/topic-page/ticket-buttons.js`    |
| the summary cards of a topic             | `js/topic-page/topic-page.js`        |
| a topic card on the home page            | `js/home-page/topic-card.js`         |
| the add / edit ticket window             | `js/topic-page/ticket-dialog.js`     |
| the log time window                      | `js/topic-page/log-dialog.js`        |
| Copy summary or CSV                      | `js/import-export/reports.js`        |
| colours and sizes                        | `css/`                               |

## Words used in the code

- **topic**: a group of tickets (one card on the home page)
- **ticket**: one Mantis ticket. `ticket.ticket` is its title, `ticket.dev` is your estimate in days
- **log**: time spent on a ticket on one day. `log.md` is in Mantis Days
- **rate**: how many Mantis Days one of your days is worth (for example 0.8)
- **openTopic**: the topic whose page is open (`null` on the home page)
- **draw…()**: draws part of the page again from the data
