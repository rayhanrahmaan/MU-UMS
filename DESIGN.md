# Design guide

The interface is a sister product of the Metropolitan University website. It shares the colours,
the typeface and the slanted bands of the logo. The layouts are its own.
All names, images and numbers come from `client/src/config/university.js`.
All tokens live in `client/src/index.css`.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `navy` | #141B4D | Headings, sidebar, top bar, footer |
| `navy-deep` | #0E1338 | Hover and borders on navy |
| `crimson` | #E31E24 | Heading underline, selected tab, contact icons, danger |
| `slate` | #525252 | Body text |
| `royal` | #2563EB | Buttons, links, focus ring, stat icons |
| `canvas` | #F4F6FA | Work area behind cards |
| `line` | #DFE3EC | Card borders and dividers |
| `field` | #858DA0 | Input borders, 3:1 on white |
| `positive` | #15803D | Success, free slots |
| `caution` | #B45309 | Warnings, late |

- Crimson text on navy is only for titles of 19px bold or larger. Smaller text on navy is white.
- Colour never carries a meaning alone. Add a word or an icon.
- Crimson marks the current place or a problem. Royal blue marks something to click.

## Type

Montserrat variable, self-hosted. Body text is 15px with a line height of 1.55.

| Role | Size | Weight |
| --- | --- | --- |
| Hero title | 32 to 44px | 800 |
| Page title | 24 to 28px | 800 |
| Section heading | 20px | 700 |
| Card title | 16px | 700 |
| Body | 15px | 500 |
| Label and meta | 13px | 600 |

- Page and section headings are navy with a crimson underline, 44px wide and 4px thick.
- IDs, CGPA, marks and times use tabular numbers (`tabular-nums`).
- Sentence case for buttons and labels. No text in all capitals except codes.

## Space and shape

- Spacing follows a 4px grid. Cards use 20px padding on mobile and 24px on desktop.
- Page gutter: 16px on mobile, 32px on desktop. Content is at most 1200px wide.
- Cards: white, 20px radius, 1px `line` border, soft shadow. Do not nest cards.
- Inputs and buttons: 12px radius, 44px high. Badges are 8px radius.
- Selected tab: solid crimson block, white text, 10px radius.

## Slanted shape

- The angle is 18 degrees from vertical, made with `skewX(-18deg)`. Use the `Bands` components.
- It appears only on the login page, the sidebar, the student banner and printed documents.
- Text sits on one band only. It never crosses into a second colour.
- The login page has one band for a campus photo. Without a photo the band stays plain.

## Layout

- Each role has its own dashboard layout. Start from the question the role asks first:
  student "where do I go next", teacher "start my class", admin "what needs me".
- One main element per screen. Avoid rows of identical boxes. Use lists, a wide and a narrow
  column, or one panel with dividers.
- Tables become stacked rows below 768px. Actions stay reachable with a thumb.
- The project notice shows on every page.

## Charts

- Horizontal grid lines in `line`, no chart border, axis labels 12px in `slate`.
- One series uses `royal`. A second series uses `navy`. Crimson marks a limit or a problem.
- Label the last or the highest value directly. Prefer this to a legend.
- Every chart has a text summary for screen readers and an empty state.

## Motion

- Motion only answers a user action: hover, press, open, save. 150ms, ease-out.
- No motion on page load, no carousels, no confetti.
- `prefers-reduced-motion` turns transitions off.

## States

- Loading: grey skeleton in the shape of the content.
- Empty: one sentence on what is missing, and the button that fixes it when there is one.
- Error: what went wrong and a "Try again" button. Never a raw error code.
- Form errors sit under the field and use an icon and text.

## Words

- Name the thing and the action: "Add cohort", "Reset password". Avoid "Submit" and "OK".
- Keep one word per thing: sign in, archive, deactivate, temporary password.
