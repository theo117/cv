# Ask Theo AI

A chat assistant that answers questions about Theodore's published professional
profile. It is an addition to the portfolio: one line in `app/layout.tsx` mounts it.

**Current phase: demo mode.** Replies are prepared answers built from
`data/professional-profile.json`. No AI model runs and no message leaves the
browser. The interface says so with a "Demo" badge and a note under the input.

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

The value is copied in at build time, so changing it requires a new build. To
approve the assistant for the live site, set it to `true` in the hosting
provider's build environment. When it is off, no assistant markup is rendered; the
page still downloads about 2 KB (gzipped) of unused launcher code.

## How the pieces fit

```text
app/layout.tsx
  ChatWidget            open or closed, loads the panel, contains crashes
    ChatLauncher        the floating button
    ChatPanel           loaded on first use
      ChatHeader        new conversation, minimise, close
      ChatMessage       one question or reply
      SuggestedQuestions
      ChatInput
      useConversation   the messages, and sending, stopping and retrying
        lib/ai/client.ts        picks a client, applies shared rules
          lib/ai/mock-client.ts    streams an answer word by word
          lib/ai/mock-answers.ts   finds the answer in the profile
```

| File | Responsibility |
| --- | --- |
| `lib/ai/types.ts` | `AiClient`, the contract between the interface and any AI service |
| `lib/ai/client.ts` | `createAiClient()` chooses the service; `streamReply()` adds the timeout, empty-reply check and error conversion |
| `lib/ai/errors.ts` | `AiClientError`, which carries one of five known codes |
| `lib/ai/config.ts` | Feature flag, endpoint address, message length limit |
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

The mock waits 650 ms, then yields a word every 28 ms.

Stop calls `abort()` on an `AbortController`. The client is given its `signal`, and
must stop when that fires. `streamReply` also aborts if no text arrives for 30
seconds. It measures silence rather than total time, because a small model on a
modest server may be slow but still working.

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

## Connecting the FastAPI backend

The planned endpoint is `POST https://ai.teodordev.co.za/api/v1/cv/chat`, with
`{ "message": "What is TradeFlow SA?", "history": [] }`.

1. Add `lib/ai/http-client.ts`. This version assumes the backend streams plain
   UTF-8 text; if it sends server-sent events, parse them here.

   ```ts
   import { AiClientError } from "./errors";
   import type { AiClient, AiErrorCode } from "./types";

   const codes: Record<number, AiErrorCode> = { 429: "rate-limited", 504: "timeout" };

   export function createHttpClient(endpoint: string): AiClient {
     return {
       mode: "live",
       async *send(request, signal) {
         const response = await fetch(endpoint, {
           method: "POST",
           headers: { "Content-Type": "application/json" },
           body: JSON.stringify(request),
           signal,
         }).catch(() => { throw new AiClientError("network"); });
         if (!response.ok || !response.body) {
           throw new AiClientError(codes[response.status] ?? "unavailable");
         }
         const reader = response.body.getReader();
         const decoder = new TextDecoder();
         while (true) {
           const { done, value } = await reader.read();
           if (done) return;
           yield decoder.decode(value, { stream: true });
         }
       },
     };
   }
   ```

2. In `createAiClient()`, return `createHttpClient(endpoint)` when `chatEndpoint()`
   gives an address, and the mock otherwise.
3. Set `NEXT_PUBLIC_AI_API_BASE_URL` and rebuild.

No component changes. The Demo label disappears because `mode` is `"live"`.

The backend must protect itself, because anyone can call a public endpoint without
using this page. It needs its own message length limit, rate limiting, CORS rules
for `https://cv.teodordev.co.za`, and a system prompt restricted to published
information. It should treat `history` as untrusted, since a caller can invent it.
Before going live, also tell visitors that their messages are sent to a server.

## Security and privacy

- Replies are rendered as React text, which escapes HTML. `dangerouslySetInnerHTML`
  is not used. `ReplyText` recognises only paragraphs, lists and `**bold**`.
- Web addresses in replies are not made clickable, so a manipulated model could not
  present a harmful link.
- `NEXT_PUBLIC_` variables are visible to every visitor. Never put a key in one.
- Answers use only facts already shown on the portfolio.

## Accessibility

- Opening moves focus to the input, or to the panel on touch devices so that the
  keyboard does not cover it. Closing returns focus to the launcher.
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
  layout shift. It lifts when "Explore my work" or the last footer link would be
  underneath it. An `IntersectionObserver` detects that without a scroll listener.

## Tests

`npm test` covers the flag, the answers, streaming, cancelling, timeouts and errors
in `tests/ai-assistant.test.mjs`. It loads the real TypeScript files. Interface
behaviour was checked in Chrome during development; there is no committed browser
test, because the project has no browser testing dependency.

## Known limitations

- Demo answers are prepared, and cover a limited range of questions.
- If the panel fails to download, retrying needs a page reload, because the bundler
  remembers the failure. The launcher offers one once the site is reachable.
- Moving between pages through a full page load clears the conversation.
