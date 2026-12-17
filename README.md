# Meeting Room Booking

A UI for booking a single meeting room: pick a date, view bookings, create, edit and delete them.
React 19 + TypeScript (strict) + Vite, Tailwind v4 + shadcn/ui, TanStack Query, react-router, dayjs.

- **Demo:** https://meeting-room-booking-silk-eta.vercel.app
- **Repository:** https://github.com/Gintako666/madDevs
- **Time spent:** +- 3 hours
- **AI chat transcript:** `ai-transcript.md`

## How to run

```bash
npm install
cp .env.example .env     # the defaults work as is
npm run dev              # http://localhost:5173
```

Other commands: `npm test` (Vitest), `npm run build`, `npm run lint` (oxlint), `npm run preview`.

The "server" data is stored in the browser's `localStorage` (key `maddevs:bookings`). To reset to the demo data, delete the key and reload the page.

### Configuration (`.env`)

Vite exposes only variables prefixed with `VITE_` to the browser. `.env` is gitignored; a template lives in `.env.example`. On the hosting platform (Vercel) the same variables must be set in the project settings, otherwise the app throws a clear error on startup.

| Variable | Default | Purpose |
|---|---|---|
| `VITE_WORK_DAY_START` / `VITE_WORK_DAY_END` | `09:00` / `18:00` | working day, **in UTC** |
| `VITE_MIN_DURATION_MINUTES` / `VITE_MAX_DURATION_MINUTES` | `30` / `120` | duration limits |
| `VITE_SLOT_STEP_MINUTES` | `30` | step of the time dropdowns |
| `VITE_USE_MOCK_API` | `true` | `true`: in-browser mock server; `false`: real backend |
| `VITE_API_BASE_URL` | empty | backend URL without a trailing `/`; empty = same origin |

**Switching to a real backend:** set `VITE_USE_MOCK_API=false` and `VITE_API_BASE_URL=https://...`. The application code does not change: requests always go to `/api/bookings...`, the mock merely replaces `fetch`.

## What is implemented

Business rules (a single `validateBooking` function in `shared/lib/booking`, used by both the form and the mock server):

1. times are within the working day; 2. start is before end; 3. minimum duration 30 minutes; 4. maximum duration 2 hours;
5. bookings do not overlap (touching boundaries are allowed, intervals are half-open);
6. no booking in the past (neither past days nor past time today);
7. a booking being edited does not conflict with itself;
8. the server may answer `409` even if the UI thought the slot was free.

**UI states:** loading (skeleton), empty, error with a "Retry" button, submitting (spinner, form disabled), success (toast).

**Server errors:**
- `409`: the form stays open and the entered values are kept, "This time was just taken" is shown, the list is reloaded, and once refreshed the overlap error is highlighted on the relevant field (start or end);
- `422`: server-side errors are shown next to the fields;
- `404` on edit (the booking was deleted in another tab): the form does not close, the user sees a message and keeps their data; on delete, `404` is treated as success;
- network failures and `5xx`: clear messages, no data is lost.

**Extras:**
- state in the URL: date `?date=YYYY-MM-DD`, open dialog `?bookingId=<id>#edit-booking`, `#new-booking`, `#delete-booking`. Reload and "Back" work, and the link can be shared;
- moving a booking to another date from the edit form;
- the "New booking" button is disabled when no room is left on the selected day; finished bookings cannot be edited or deleted;
- the dropdowns list only valid times (pick an end and the start options are narrowed accordingly), and have a clear button;
- 404 page;
- accessibility: labels and `aria-describedby` on fields, focus moves to the first invalid field after a failed submit, `aria-live` for the list and errors, keyboard navigation (Radix);
- responsiveness: on phones the card moves the status and buttons to a second row, and the date picker hides its arrows.

## Time zones

All dates and times in the API and in every rule are **UTC**. The working day is 09:00–18:00 UTC, and "today" and "now" are also computed in UTC. The user sees times **in their own time zone**, so two people in different zones see the same booking as, say, 11:00 and 12:00; this is expected. The page header shows what the working day corresponds to in your zone. The date selected in the calendar is a UTC day.

## Architecture

Classic FSD, imports go only downwards through the layers:

```
src/
  app/        router, providers
  pages/      bookings (page + hooks), not-found
  widgets/    booking-list
  features/   booking-form, delete-booking
  entities/   booking (card, status, dialog state in the URL)
  shared/
    api/      typed client + TanStack Query hooks (useBookings, useCreateBooking, ...)
    mocks/    mock server (fetch-compatible function) + localStorage
    lib/      time, validation, error messages
    config/   settings from .env (the only place that reads env)
    ui/       low-level components (shadcn)
```

- **The API layer is separated from the UI.** Components only know the hooks from `shared/api`. The contract (`contract.ts`) mirrors the assignment, and the client throws typed errors (`ConflictError`, `ValidationError`, `NotFoundError`, `NetworkError`, ...).
- **The mock is realistic:** it is a `fetch` function built on real `Request`/`Response` objects, with statuses 200/201/204/400/404/409/422/500 and a 400 ms latency.
- **Logic is extracted from components into hooks** (`use-booking-form`, `use-bookings-page`, ...); components only render.
- **Renders:** a shared "now" clock with minute precision, memoized list rows and form fields, stable callbacks.
- After any mutation only the affected dates are refetched (the current one and, when moving a booking, the new one).

## Tests

149 tests (Vitest, Testing Library): validation and edge cases, time and time-zone handling, the mock server by status, the API client and hooks, the form (including `409` with input preserved, editing without conflicting with itself, moving to another date), the list (loading/empty/error), and the page (URL, dialogs, `404`).

## Not done and limitations

- No visual day timeline, only a list.
- The ban on editing and deleting finished bookings exists only in the UI; the mock server does not forbid deleting them. Editing an already-started booking is blocked by the "not in the past" rule.
- No authentication or booking owners, no recurring meetings.
- No e2e tests in a real browser and no screenshot tests, so the layout on narrow screens is not covered by automated checks.
- The bundle is about 600 KB (≈190 KB gzipped): the code is not split into chunks and `React.lazy` is not used for the dialogs.
- The user's time zone is taken from the browser (`Intl`); a different one cannot be chosen.
