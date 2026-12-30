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
| `crimson` | #E31E24 | Slanted marks, selected tab, icon of the selected menu item, contact icons, danger |
| `slate` | #525252 | Body text |
| `royal` | #2563EB | Links, small actions, focus ring, icons, bars |
| `canvas` | #EFF2F9 | Page background of the signed-in area. The login page uses #F4F6FA |
| `line` | #DFE3EC | Card borders and dividers |
| `field` | #6B7387 | Placeholder text and icons in compact inputs |
| `fill` | #F4F6FB | Inside of form fields |
| `soft` | #D9DFEC | Thin border of form fields |
| `sky` | #E3ECFF | Icon square in a form field |
| `coral` | #FF6B6F | Crimson titles and icons on navy, where #E31E24 is hard to read |
| `positive` | #15803D | Success, free slots |
| `caution` | #B45309 | Warnings, late |

- Text and icons on navy are white or `coral`. Plain crimson on navy is only for shapes.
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

- Page titles (27px) and card titles (17px, `CardTitle`) are extra bold with a slanted crimson mark on the left.
  No underline in the signed-in area. Headings on the login page have a straight crimson underline.
- IDs, CGPA, marks and times use tabular numbers (`tabular-nums`).
- Sentence case for buttons and labels. No text in all capitals except codes.

## Space and shape

- Spacing follows a 4px grid. Cards use 20px padding on mobile and 24px on desktop, with 22px between cards on dashboards.
- Page gutter: 16px on mobile, 32px on desktop. Content is at most 1256px wide.
  Only the routine editor is wider: 1576px, set with `data-wide`.
- Cards in the signed-in area: white, 18px radius, soft navy shadow (`shadow-soft`), no border.
  On the login page: 20px radius and a thin border.
- Inside a card use rows, dividers, progress bars, charts and status labels. Never a second box with its own
  border or shadow.
- Only a card that can be clicked lifts on hover.
- Form fields and the large main button: 12px radius, 58px high. Other buttons and compact inputs: 44px high.
  Buttons in a table row: 36px. Main links in a card (`MainLink`): 50px. Status labels: 8px radius.

## Slanted shape

- The angle is 18 degrees from vertical, made with `skewX(-18deg)`.
- Login page: the hero bands, the login card header, the Active Students card and the footer link mark.
- Signed-in area: the stripes of the dashboard banner, the mark before a page or card title, the corner of a section card,
  the end of a main button and the mark in the bottom bar. Printed documents use it too.
- Text never goes over a stripe. `Banner` keeps 132px free on the right on phones and 180px on desktop.

## Scope

- `.app-shell` wraps the signed-in area, the password page and the activation page. It changes the tokens there.
- The Tailwind variant `app:` styles a shared component only inside `.app-shell`. Use it when the login page
  needs the old look of the same component.

## Menu

- Navy sidebar, 256px wide: white logo, small labelled groups, profile card with name, ID and sign out.
- The selected item is a tab in the page colour. Two curved corners join it to the work area. Its text is navy and
  bold, its icon crimson. It slides to the new item in 250ms.
- Hover: white text and a 4px move to the right.
- The round button on the edge switches to a 78px icon menu with tooltips. The device remembers the choice.
- A crimson badge shows only a real count of waiting work. A hidden text explains the number.
- Below 1024px the menu slides in, closes with Escape, and a bottom bar holds the first four pages of the role.
- `components/layout/navigation.ts` lists only pages that work. Add a page when its step is built.

## Layout

- Use the named breakpoints (`sm`, `md`, `lg`, `xl`). A breakpoint in px can lose to them, because
  they are in rem and Tailwind does not sort the two units together.
- White top bar, 64px high, at the very top of the window. The sidebar has the full window height.
- Something sticky inside a page uses `top-21` on wide screens, or `top-16` when it touches the top bar. At the bottom it must clear the bottom bar on phones.
- Tables: header row in the page colour, 16px above and below each row, light blue row hover, actions on the right.
  Below 768px each row is a card with its actions at the bottom.
- The project notice shows once per page, as one small line at the bottom: in the bottom bar of the footer on public
  pages, and after the content in grey (`ProjectNotice`) on signed-in pages. Never on top and never in a document.

## Dashboards

The approved reference is `dashboard-preview.html`, which is not in the repository.

- Each starts with one navy `Banner`: 20px radius, title 27px, facts 18px with a 13px label. Near the right end it
  has a crimson and a grey (#8A8F9E) stripe, both 44px wide, 26px on phones, with navy after them.
- Two columns from 1024px, 1.55 to 1, with 22px gaps. One column below.
- Classes and items are plain rows (`RowList`, `Row`) with thin lines between them. The one that is on now or next
  has a light blue background. No box inside a card.
- Student, "where do I go next": facts in the banner. Classes of the day and CGPA trend on the left. Attendance by
  course, this semester and classes per day on the right.
- Teacher, "which class is next": the next class and "Start Live QR Attendance" in the banner, one card per section
  with its average attendance. Then attendance trend and day on the left, marks to finish and classes per day on the right.
- Admin, "what needs me": the six stages of the semester in the banner. Then actions and routine status, attendance by
  week and seats by course, and setup over the full width.
- Staff: "Find a student" in the banner, then the newest transcripts and the semester.
- The student banner also shows the dues. A documents card on the right shows the state of each paper.
- Each dashboard also has the three newest notices. The admin sees the next events next to them, and the week of the semester
  below the routine status.
- Show real records only. Leave a section out until its step is built.

## Status colours

| Colour | Meaning |
| --- | --- |
| Green | Done, open, live |
| Amber | Waiting, needs a look |
| Red | Problem, blocked, full |
| Blue | Information |

Always add text. Use `Badge` for labels and `ProgressBar` for bars, with the numbers next to the bar.

## Routine and registration

- The week grid is white with thin lines and a navy day header. A crimson line marks today.
  It has one column per working day and one row per period. The break is a thin row of its own.
- A class card is light blue with a coloured left edge: royal for theory, navy for lab. The word "lab" is always written too.
- While a class looks for a place, free slots are green with a check mark and the room. Blocked slots are red
  with a reason of two or three words. The full reason shows as a message after a click or drop.
- Every drag has a second way: select the class, then choose a slot. This works with touch and keyboard.
- A card slides to its new place in 220ms. A card that cannot be saved slides back.
- Admin: full editor. Teacher: the whole week and the load per day. Student: one day as a timeline.
- `SegmentedControl` is the app tab style for a choice inside a page.
- Registration: in the small week, registered classes are navy, the preview is dashed royal and a clash is crimson.
  The credit meter shows the credits of the previewed course in a lighter colour.
- A course with a registered section is light blue. A blocked section has no button and shows the reason in red.
- The week stays in view while the list scrolls. On phones it is a smaller version above the list.

## Attendance

- Present is green, late amber, absent red and excused blue. The word always stands next to the colour.
- Below 75% the bar and the number are red, with one line of text that names the course.
- Projector: fills the screen without the menu, `navy-deep` by default with a light version. The QR code is dark on a
  white panel and as large as the height allows. A bar and a number count down to the next code.
- The present count is the largest text on the projector. New names appear on top of the list.
- When the connection is lost, the old code disappears and "Reconnecting" shows. Nothing needs a click.
- `StatusButtons` shows all four choices, so a correction is one click.
- Scan page on the phone: one card, one large icon, one sentence, one button.

## Results

- Status steps: draft, submitted, approved, published. Done steps are green with a check mark, the current one navy.
  One sentence tells what the status means.
- Marks table: fields of 44px, the name stays in view on the left, total and grade on the right. Enter and the arrow
  keys move between fields.
- A grade is grey until every mark is entered. A mark above the maximum turns the field red and is not saved.
- The save sign says "Saving", "Saved" or "Not saved" with a button to try again. It stays in view.
- `ConfirmDialog` asks before anything that other people notice: closing a class, submitting, approving, publishing.

## Planner

- A `.grade-slider` has one stop per grade. The projected CGPA is the largest number and stays in view while the sliders move.
- A line of text always says that nothing is saved. A course without a planned grade shows "Not planned".

## Documents

- All papers come from `LetterheadPdf` in `server/src/documents`: A4, 42pt margins, Montserrat, logo on the left and
  slanted stripes in the top right corner. Text never goes over the stripes.
- Behind the text: the logo at 7% and one diagonal SPECIMEN per page, thin and light grey (#CDD2DC). No other mark.
- Later pages have a small header with the title, student and serial. Every page has its number.
- A table title never stands alone at the end of a page. The last row stays with its totals, and the signature with
  the block above it. After a page break the table title comes again with "continued".
- Public check page: valid is solid green, superseded amber with a border, revoked solid crimson, not found white with
  a grey border. Each has its own icon and begins with a different word.
- A locked document shows an amber panel with the reason and what to do. It never shows a dead button.

## Notices and events

- The bell stands in the top bar on every page. A crimson number shows the unread notices and the screen reader name says it too.
  The panel holds the six newest ones. On phones it is as wide as the screen.
- `NoticeItem` is the only look of a notice in a list: a slanted mark, crimson and extra bold while unread, grey after that.
- A notice opens in a dialog, and that marks it as read. The dialog always says who wrote it and who gets it.
- A new notice shows one short message. It never moves the page.
- `ManagedList` is the page of the writers, for notices and for events.

## Routine generator

- The dialog first explains impossible inputs, one short sentence for each. A blocking problem has no start button.
- While it runs: classes placed, best score, time and Cancel. Classes appear one after another on the overview of all Batch-Sections.
- The result has two buttons: use the plan, or go back to the draft. Classes without a place are listed with a reason.

## Charts

- Horizontal grid lines in `line`, no chart border, axis labels 12px in `slate`.
- One series uses `royal`. A second series uses `navy`. Crimson marks a limit or a problem.
- Label the last or the highest value directly. Prefer this to a legend.
- Analytics: three facts in the banner. Grade spread and attendance by week on the left, pass rate and seats by course on the
  right. The filters stand in one row above the charts. Pass rates below 60% and full courses are red.
- Grade columns have the count on top and the grade below. F is crimson.
- Every chart has a text summary for screen readers and an empty state.

## Motion

- Motion only answers a user action: hover, press, open, save. 150 to 250ms, 200ms by default, ease-out.
- One exception: the numbers in University at a Glance count up once, in 1.2 seconds, when they first appear.
- The menu tab slides in 250ms. The sidebar width changes in 200ms.
- No other motion on page load, no carousels, no confetti.
- The routine generator shows its classes one by one, because the user started it.
- `prefers-reduced-motion` removes lifts, slides, ripples and the count-up. Colour changes stay.
- Touch screens have no hover effects. They only show the press effect.

## Buttons, links and inputs

All of these come from `components/ui` and `index.css`. Do not restyle them on one page.

| Element | Look | Hover |
| --- | --- | --- |
| Main: `Button` `main` or `MainButton` | Navy, slanted crimson end with an arrow | Crimson sweeps across, lifts 2px, arrow moves right |
| `secondary` | White, thin border | Navy fills in from the left, text turns white |
| `soft`, a small action | Light blue, dark blue text | Blue, white text |
| `danger` | Light red, dark red text | Crimson, white text |
| `quiet`, login page only | Blue text | Light blue tint |
| Tabs | The selected tab is a solid crimson block that slides | Light blue |
| Header links on the login page | Plain text | A 2px crimson underline grows from the left |

- Every button shrinks to 97% with a ripple when pressed, shows a spinner while it loads, is 60% visible when
  disabled and has a 3px outline on keyboard focus.
- One main button per section. An empty state that repeats the action uses `secondary`. Repeated actions in rows
  use `soft`, or `danger` when they take something away.
- `MainButton` is the 58px version that completes a form. It shows a check mark on success.

### Form fields

`Field` and `PasswordField` are for every labelled input. `Input` and `Select` are compact versions for
search, filters and rows inside a form.

- The label sits inside the field. It moves up on focus, with a value and with browser autofill.
- The placeholder is an example and shows only while the field has focus.
- Each field has an icon in a 38px `sky` square.
- Hover: white fill. Focus: blue border, soft glow, solid blue icon square.
- Error: light red fill, crimson border and a short message. One line below each field is always kept free
  for the hint, warning or error, so the form does not move. The login password keeps two lines.
- Passwords have a show button and a Caps Lock warning.
- A new password has a strength meter below it: four steps in crimson, amber, blue or green, and always the word next to
  them. It is typed twice.
- Keyboard focus on buttons and links is a 3px blue outline, or white on navy.

## Login card

- Looks like an ID card: 18px radius, deep navy shadow, no border, navy header with crimson and grey stripes.
- Role tabs have no box: icon above label, a thin line below the row and a 4px crimson line that slides.
  Left, Right, Home and End switch tabs.
- Below the button: "First time here?" with a blue link to the activation page, then the line about a forgotten password.
- A valid student ID shows a green check. An error shakes the card 4px.

## Footer

- Compact and navy: about 320px high on a laptop with the bottom bar, never more than 360px.
- 40px above the content, 28px before the bottom bar, 40px between columns. The bottom bar is 52px high.
- Four columns from 1024px (1.2, 2, 0.8, 1.3), two from 640px, one below. On phones, Departments and
  Quick links are accordions. Departments use two inner columns of 4 with a 24px gap.
- Logo 170px wide. Tagline 14px, at most 230px wide.
- Titles: 15px bold `coral` with a crimson line, 24px wide and 2px high.
- Links 14px with 8px between them. On phones every link and button is at least 44px high.
- The email address stays on one line with its copy button.
- Link hover: white text moves 6px right and a slanted crimson mark appears outside the text. Use transforms,
  so nothing else moves.
- Contact hover: the 32px icon square turns crimson and its icon white.
- Links that leave the app open a new tab and say so to screen readers. In lists an external icon shows on
  hover and keyboard focus. Its space is always kept.

## Content cards on the login page

- University at a Glance: four cards, 4 columns on desktop, 2 on tablet, 1 on mobile. Active Students is
  wider and navy. Each card has an icon badge, a large number, a label and one short line.
  The number always stays on one line. Its size follows the width of the card.
- On hover a stat card lifts 4px, its border turns blue and its icon badge turns crimson.
- Announcement: category, date, title, short text and "Read more", which opens the full text in a dialog.
- Event: a date block with a crimson month above a navy day, then title, time and place.
- On hover an announcement or event shows a crimson line on the left and its title turns blue.

## States

- Loading: grey skeleton in the shape of the content.
- Empty: one sentence on what is missing, and the button that fixes it when there is one.
- A page that cannot be drawn shows `ErrorBoundary` with a reload button. The menu stays.
- Error: what went wrong and a "Try again" button. Never a raw error code.
- Form errors sit under the field and use an icon and text.

## Long text and small screens

- Names, titles and addresses go to the next line. Only the profile card of the menu and class cards cut them off.
- In a flex row the text gets `min-w-0` and the number or button next to it `shrink-0`.
- Every page works from 320px. Only the routine grid, the plan overview and the marks table scroll sideways, inside their card.
- `PageHeader` also names the browser tab. A page without it calls `usePageTitle`.

## Words

- Name the thing and the action: "Add Batch-Section", "Create new code". Avoid "Submit" and "OK".
- Keep one word per thing: sign in, archive, deactivate, reactivate, activation code. "Activate" is only for
  the first use of an account with a code.
- A class group such as CSE-59-A is always a "Batch-Section" on the screen, also in the middle of a sentence. A "section"
  is a course section such as CSE-311 A. In the code a Batch-Section is a `cohort`.
