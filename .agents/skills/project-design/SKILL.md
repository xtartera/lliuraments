---
name: project-design
description: Design rules for the pages of this app, which must look like a finished product and not a prototype. Use it whenever you create, change or review HTML or CSS.
---

# Project design

The pages must look like a finished product, not a prototype. All the rules below apply. Text shown to the user is in Catalan.

## Structure

- Use semantic HTML: a `header` with the application name in an `h1`, a `main`, a `section` with its own `h2` for each block, and a `footer`.
- The `html` element has `lang="ca"`.
- The `head` has `meta charset`, `meta viewport` and a descriptive `title`.

## Styles

- All styles go in `webs/styles.css`. No `style` attribute in the HTML and no styles set from JavaScript.
- Colours, spacing and radii are defined only once, as CSS variables in `:root`.
- Use a single font family, the system one, with a base size of 16px or more.
- The content is centred, with a maximum width of 1280px.
- Each block is a card with a white background, a soft border and rounded corners, on a light grey page background.

## Tables

- Column headers are `th` elements with `scope="col"`.
- The name of each row is in a `th` with `scope="row"`.
- Rows are separated by a thin line, and cells have enough padding.
- Every data cell has a `data-label` attribute with the title of its column, which is used on mobile.

## Statuses

- Statuses are shown as badges with text and a soft background colour: green for "Lliurat", amber for "Tard" and grey for "Pendent".
- Colour is never the only clue: the text is always there.

## Density (width of 700px or more)

- The main table is the centrepiece of the page and must be compact.
- Each row has a single line of content and is no taller than 56px.
- Inside a cell, the status and the date sit side by side, never one below the other, and the date is small text.
- The actions ("Edita", "Esborra") are small text-only buttons, with no background or border.
- In a student row, the actions sit next to the name, on the same line.
- A practice header is narrow: the column has a maximum width of 200px (`max-width`), the title may take two lines (`white-space: normal`) and, below it, a single line of small text holds the date, the days and the actions.
- The student name column is no wider than 280px.
- As a result, with three practices and the summary columns, the whole table fits without horizontal scrolling in a 1280px window.
- The first column stays fixed (`position: sticky`) when the table scrolls horizontally.

## Page order

- The table comes first. The forms for adding items come at the end.

## Controls

- Everything that can be clicked is a `button` element with visible text.
- Every form field has its own `label`.
- Buttons that delete are visually distinct from the others.
- Every action gives a visible response: the table updates and, if the action fails, a message appears.

## Accessibility

- Text contrast meets level AA.
- Interactive elements have a visible focus.
- Nothing depends on the mouse only.

## Mobile (width below 700px)

The main table stops being a grid and becomes one card per student. Do this with CSS only, inside a `@media (max-width: 699px)` query, without changing the HTML.

- The table, the `tbody`, the rows and the cells become `display: block`.
- Each `tbody` row is a card with a border, a radius and a margin.
- The name cell takes the full width at the top of the card, with the whole name readable (never cut off or hidden) and its actions below or beside it. It is not sticky here.
- Each data cell is one line of the card: on the left, the column title, taken from `data-label` with `::before` and `content: attr(data-label)`; on the right, the content of the cell.
- The label takes at least half the width of the line and does not break in the middle of a word (no `word-break: break-all`).
- The table header is also visible: each practice `th` is a block with the title, the date and the actions, one below the other, before the cards.
- The other header `th` elements, which are the corner one and those of the summary columns, are hidden: on mobile only the practice ones are visible.
- The footer row is shown as one more card.
- The page never scrolls horizontally at any width from 360px up: no element is wider than the screen.

## Responsive

- The page must look good from a width of 360px up to desktop.

## Messages

- The page shows a clear message in Catalan while the data is loading, when the data cannot be loaded or saved, and when a list is empty.
