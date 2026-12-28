# Ask Theo AI

A chat assistant that answers questions about Theodore's published professional
profile. It is an addition to the portfolio: one line in `app/layout.tsx` mounts it.

It has two modes, and never switches between them on its own:

- **Demo** (the default). Prepared answers built from `data/professional-profile.json`.
  No AI model runs and no message leaves the browser. The interface says so with a
  "Demo" badge and a note under the input.
- **Live.** Questions go to the FastAPI backend, which answers with approved text or a
  self-hosted Qwen3 4B model. The note under the input says that questions are sent to
  Theodore's server. If the backend fails, the visitor sees an error, not a demo answer.

## Run it

```bash
npm run dev      # assistant shown
npm run build    # assistant hidden, unless the flag is set
```

| `NEXT_PUBLIC_AI_ASSISTANT_ENABLED` | `npm run dev` | `npm run build` |
| --- | --- | --- |
| not set | shown | hidden |
| `true` | shown | shown |
| `false` | hidden | hidden |

To check a production build with the assistant on:

```bash
NEXT_PUBLIC_AI_ASSISTANT_ENABLED=true npm run build
npx serve out
```

### Live mode on your own computer

1. Open an SSH tunnel that listens on `127.0.0.1:18000` and leads to the backend.
   Check it with `curl http://127.0.0.1:18000/ready`.
2. Copy the settings from `.env.example` to `.env.development.local`.
3. In one terminal run `npm run ai:proxy`, and in another `npm run dev`.
4. Open `http://localhost:3000`. Not `127.0.0.1:3000`: the Next.js development server
   blocks its own scripts there.

| Setting | Value |
| --- | --- |
| `NEXT_PUBLIC_AI_MODE` | `live`; anything else means demo |
| `NEXT_PUBLIC_AI_API_BASE_URL` | Backend address without a path. Without one, live mode shows an error |

Use `.env.development.local` rather than `.env.local`. Next.js also reads `.env.local`
for `npm run build`, which would put the assistant and the local address in a
production build. Git ignores both files.

**Why a proxy?** The backend accepts browsers only from the public site.
`scripts/ai-proxy.mjs` listens on `127.0.0.1:18001`, allows only the local site, and
forwards the documented JSON fields to the chat endpoint without any browser header.
It logs status and timing, never questions or answers. Nothing imports it, so it is
not part of the exported site.

### Production

Flag values are copied in at build time, so changing one requires a new build. To
approve the assistant for the live site, set it to `true` in the hosting
provider's build environment. When it is off, no assistant markup is rendered; the
page still downloads about 2 KB (gzipped) of unused launcher code.

## How the pieces fit

```text
app/layout.tsx
  ChatWidget            open or closed, loads the panel, contains crashes
    ChatLauncher        the floating button
    AskTheo             the hero button and in-page questions; opens the panel
                        through the event in lib/ai/open-assistant.ts
    ChatPanel           loaded on first use
      ChatHeader        new conversation, minimise, close
      ChatMessage       one question or reply
      SuggestedQuestions
      ChatInput
      useConversation   the messages, and sending, stopping and retrying
        lib/ai/client.ts        picks a client, applies shared rules
          lib/ai/http-client.ts    live: asks the backend
          lib/ai/sse.ts            live: splits its stream into events
          lib/ai/mock-client.ts    demo: streams an answer word by word
          lib/ai/mock-answers.ts   demo: finds the answer in the profile
```

| File | Responsibility |
| --- | --- |
| `lib/ai/types.ts` | `AiClient`, the contract between the interface and any AI service |
| `lib/ai/client.ts` | `createAiClient()` chooses the service; `streamReply()` adds the timeout, empty-reply check and error conversion |
| `lib/ai/errors.ts` | `AiClientError`, which carries a known code and, if the backend gave one, the seconds to wait |
| `lib/ai/config.ts` | Feature flag, mode, endpoint address, message length limit |
| `components/ai-assistant/use-conversation.ts` | Conversation state |
| `components/ai-assistant/use-stick-to-bottom.ts` | Follows new text unless the reader scrolls up |
| `components/ai-assistant/use-media-query.ts` | Tells the panel when it is full screen |
| `components/ai-assistant/error-text.ts` | The wording for each error code |

Styles are CSS modules, so class names cannot clash with `globals.css`. They reuse
its colour and font variables. `app/layout.tsx` stays a server component; only the
assistant itself runs in the browser.

## Conversation state

`useConversation` keeps an array of messages in a React reducer. Each has an `id`,
`role`, `content` and `status`. A reply moves through these statuses:

```text
waiting -> streaming -> complete
                     -> stopped   (visitor pressed Stop or Close)
        -> failed                 (with an error code)
```

- **Kept until cleared.** After the first opening, `ChatPanel` stays mounted and is
  only hidden, so its state survives. Leaving or reloading the page discards it.
  Nothing is written to `localStorage` or sent to analytics.
- **Minimise and Close differ.** Both keep the conversation. Minimise lets a reply
  finish, and the launcher then shows "Reply ready". Close stops it.
- **No duplicate sends.** The active request is held in a `ref`. State updates only
  take effect on the next render, so a fast second Enter could slip past a state
  check. A ref changes immediately.
- **History.** The last ten messages from completed exchanges go with each request.
  Failed and stopped replies are left out.

## Streaming and cancelling

`AiClient.send()` returns an `AsyncIterable<string>`: a sequence of text pieces that
arrive over time. The hook reads it with a loop and adds each piece to the reply:

```ts
for await (const text of streamReply(client, request, { signal })) {
  dispatch({ type: "append", id, text });
}
```

The mock waits 650 ms, then yields a word every 28 ms. The live client adds no delay:
text appears when it arrives, usually a sentence at a time.

Stop calls `abort()` on an `AbortController`. The client is given its `signal`, and
must stop when that fires. `streamReply` also aborts if no text arrives for 30
seconds. It measures silence rather than total time, because a small model on a
modest server may be slow but still working. The backend sends a `ping` every 10
seconds while a question is queued or the model is busy. The live client turns it into
an empty piece, which restarts the timer. After 8 seconds without text the interface
says that a reply can take a minute or two.

## Mock answers

`answerQuestion()` checks, in order: subjects it must decline (such as salary),
project names, follow-ups ("What stack does it use?"), named technologies, then
general topics. Anything else gets an answer that says it isn't covered.

The answers assemble text from the profile, so editing the profile updates them. If
a company or skill group they rely on is renamed, `npm test` fails. This is keyword
matching, not language understanding, so unusual wording can miss.

To see the error states under `npm run dev`, send `/fail unavailable`,
`/fail timeout`, `/fail rate-limited`, `/fail network` or `/fail empty`. Production
builds treat these as ordinary questions.

## The live backend

The contract is `docs/API_CONTRACT.md` in the backend repository. The client sends
`POST {base URL}/api/v1/cv/chat` with `message`, `history` (the last ten turns, each at
most 2,000 characters) and `"stream": true`. The reply is a stream of server-sent events:

| Event | What the client does |
| --- | --- |
| `meta`, `ping` | Restarts the silence timer |
| `delta` | Shows the text |
| `done` | Finishes the reply |
| `error` | Fails, with the reason given |
| none of the last two before the end | Treats the reply as cut off, so half an answer never looks finished |

| Backend | Error code | |
| --- | --- | --- |
| 429 | `rate-limited` | Shows the `Retry-After` time |
| 503 `at_capacity` | `busy` | Shows the `Retry-After` time |
| 408, 504, or 30 seconds of silence | `timeout` | |
| 413, 422 | `rejected` | The question itself was refused |
| Connection lost | `network` | |
| Anything else, or an unexpected format | `unavailable` | |

Before going live: the backend must be publicly reachable over HTTPS and allow the site's
origin. Then set the three `NEXT_PUBLIC_` values in the hosting provider's build
environment, with the public address as the base URL. The proxy is not needed there.

## Security and privacy

- Replies are rendered as React text, which escapes HTML. `dangerouslySetInnerHTML`
  is not used. `ReplyText` recognises only paragraphs, lists and `**bold**`.
- Web addresses in replies are not made clickable, so a manipulated model could not
  present a harmful link.
- `NEXT_PUBLIC_` variables are visible to every visitor. Never put a key in one.
- Demo answers use only facts already shown on the portfolio. In live mode the backend
  decides what may be said.
- Live requests carry no cookies or credentials.

## Accessibility

- Opening moves focus to the input, or to the panel on touch devices so that the
  keyboard does not cover it. Closing returns focus to the button that
  opened it.
- Escape closes the panel. On small screens, where the panel covers the page, Tab
  stays inside it. On larger screens the page remains usable alongside it.
- Screen readers hear each reply once, when it is complete.
- While hidden, the panel is `inert`, so it cannot be reached by keyboard.
- `globals.css` already disables animation for visitors who prefer reduced motion.

## Performance

- The first page load gains only the launcher. The panel, answers and conversation
  code download on first use, starting when the pointer or focus reaches the button.
- `ChatMessage` is memoised, so streaming re-renders one message, not all of them.
- The launcher uses `position: fixed` and moves with `transform`, so it causes no
  layout shift. It stays hidden while the hero's own button is on screen, and lifts
  when the last footer link would be underneath it. An `IntersectionObserver` detects
  both without a scroll listener.

## Tests

`npm test` covers the flag, the answers, streaming, cancelling, timeouts and errors
in `tests/ai-assistant.test.mjs`, the live client and stream parser in
`tests/ai-http-client.test.mjs`, and the proxy in `tests/ai-proxy.test.mjs`. The last two
use a stand-in backend, so they need no tunnel. All load the real source files. Interface
behaviour was checked in Chrome during development; there is no committed browser
test, because the project has no browser testing dependency.

## Known limitations

- Demo answers are prepared, and cover a limited range of questions.
- If the panel fails to download, retrying needs a page reload, because the bundler
  remembers the failure. The launcher offers one once the site is reachable.
- Moving between pages through a full page load clears the conversation.
