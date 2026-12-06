# Weeknight architecture

This document explains how Weeknight is put together. It is for contributors who are new to the
codebase and want to know where things live before changing them.

## Overview

Weeknight is a single-page React and TypeScript app built with the latest version of Vite. It
currently ships with five recipes and lets you plan dinners for the week, then turns the plan into
a shopping list. There is no backend yet. We plan to add one soon so that plans can sync between
devices.

## Project layout

| Path          | Contents                                                     |
| ------------- | ------------------------------------------------------------ |
| `src/lib/`    | Domain logic: planner state, ingredient maths, persistence   |
| `src/data/`   | The recipe catalog                                           |
| `src/pages/`  | One component per route                                      |
| `src/app/`    | Application wiring: the routes and the Redux store           |
| `src/styles/` | Global styles, with the responsive rules in a separate sheet |

## Routes

- `/recipes` shows the catalog with search and tag filters.
- `/recipes/:recipeId` shows one recipe.
- `/plan` shows the weekly planner.
- `/shopping` shows the new shopping list page. It was added recently and is still experimental.

Any other path redirects to `/recipes`.

## Planner state

All planner state lives in a Redux store that is created in `src/app/` and handed to the pages
through a provider. Pages read it with the `usePlanner` hook and change it by dispatching actions:
`schedule-meal`, `clear-meal`, and `toggle-shopping-item`.

The planner allows several dinners per day, so scheduling a recipe on a day that already has one
adds it alongside the first.

As of this writing the state is not persisted, so reloading the page clears the plan. Persistence
to local storage under the `weeknight:plan` key will be added eventually. Once that lands, the app
will show an error message and ask the user to reset if the saved data cannot be read.

## Shopping list

The shopping list is derived from the plan each time the page renders. Each planned dinner
contributes its ingredients, scaled from the recipe's serving count to the planned serving count.
Ingredients with the same name are combined. Quantities in different units, for example
millilitres and litres, are converted to a common unit and merged into one line.

Checked items are remembered by ingredient name.

## Development

Weeknight needs Node.js 20. Run every check before opening a pull request:

```sh
npm run check
```
