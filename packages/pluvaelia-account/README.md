# Pluvaelia accounts

Sign-in with Google and the diagrams that Pluvaelia Studio saves for a person. Studio works without
it: when a setting below is missing, it shows no sign-in and keeps the diagram in the browser.

## Settings

| Variable               | Meaning                                                                 |
| ---------------------- | ----------------------------------------------------------------------- |
| `DATABASE_URL`         | A Postgres database, such as the one that Neon adds to a Vercel project |
| `GOOGLE_CLIENT_ID`     | An OAuth client of the type "Web application" in Google Cloud           |
| `GOOGLE_CLIENT_SECRET` | The secret of that client                                               |
| `GEMINI_API_KEY`       | A key from Google AI Studio. Without it nobody can draw with AI         |
| `PLUVAELIA_AI_MODEL`   | Another Gemini model than `gemini-3.5-flash-lite`                       |

The tables are made at the first request. In Google Cloud, add the address of each site as an
authorized redirect URI: `https://<your site>/api/account/callback`, and
`http://localhost:8090/api/account/callback` for `pnpm start:api`.

## What is kept

- `account`: the number that Google gives the person, their email address and their name.
- `session`: a hash of the cookie, for 30 days. The cookie itself is only in the browser.
- `diagram`: name, code and time. At most 50 for one person.
- `diagram_version`: earlier code of a diagram. At most 20, and one in ten minutes.
- `chat_message`: what a person and the AI wrote about a diagram, with the code where it changed. At
  most 100 for one diagram.
- `ai_call`: when a person sent a message, for an hour.

Deleting the account deletes all of it. The limits are in [`src/diagrams.ts`](./src/diagrams.ts).

## Drawing with AI

[`src/ai.ts`](./src/ai.ts) sends the message, the open diagram and the guide of the AI skill to Gemini.
The engine reads the answer before anybody sees it. When it cannot be drawn, its errors go back to the
AI, two times at most. One person can send 15 messages in a minute and the whole site 60, which the
first paid tier of Gemini can read. On the free plan Google refuses some of them sooner. When Google says that its limit for the day is reached, Studio says so. These limits, and the countries where Google does not allow its free
plan, are in [`src/chat.ts`](./src/chat.ts).

## How a change is saved

Every diagram has a revision that goes up by one with each change. Studio names the revision it knows,
and the server refuses to write over a newer one, so two devices cannot lose each other's work.
