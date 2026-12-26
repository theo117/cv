# Ask Theo AI: implementation and verification

Completed locally on 26 December 2026. Nothing was committed, pushed or deployed, and no project dependencies were added.

## Result

The portfolio has a floating chat assistant that answers questions about Theodore's published professional profile. This phase covers the interface and a mock AI client. Replies are prepared answers, labelled as demo mode; no AI model runs and no message leaves the browser.

The assistant is shown by `npm run dev` and hidden in production builds until `NEXT_PUBLIC_AI_ASSISTANT_ENABLED=true` is set. The design, content, animations, navigation, metadata, CV files and static export configuration of the existing site are unchanged.

`docs/AI_ASSISTANT.md` explains how it works, how to run it and how to connect the FastAPI backend. This report records what changed and how it was checked.

## Files modified

| File | Change |
| --- | --- |
| `app/layout.tsx` | Reads the feature flag and mounts the assistant after the page content |
| `package.json` | Adds the new test file to `npm test` |

## Files created

| Files | Purpose |
| --- | --- |
| `components/ai-assistant/ChatWidget.tsx` | Entry point: open and closed state, loading the panel, containing crashes |
| `components/ai-assistant/ChatLauncher.tsx`, `ChatLauncher.module.css` | Floating button |
| `components/ai-assistant/ChatPanel.tsx`, `ChatPanel.module.css` | Chat panel, focus handling and small-screen layout |
| `components/ai-assistant/ChatHeader.tsx`, `ChatInput.tsx`, `ChatMessage.tsx`, `SuggestedQuestions.tsx`, `TypingIndicator.tsx` | Parts of the panel |
| `components/ai-assistant/use-conversation.ts`, `use-stick-to-bottom.ts`, `use-media-query.ts` | Conversation state, scrolling and screen-size hooks |
| `components/ai-assistant/types.ts`, `error-text.ts` | Message type and error wording |
| `lib/ai/types.ts`, `client.ts`, `errors.ts`, `config.ts` | AI client contract, shared request rules, error type and settings |
| `lib/ai/mock-client.ts`, `mock-answers.ts`, `suggested-questions.ts` | Demo client, answers built from the profile, and conversation starters |
| `tests/ai-assistant.test.mjs` | Unit tests |
| `.env.example` | Documents the two public environment variables |
| `docs/AI_ASSISTANT.md` | Guide for developers |
| `docs/AI_ASSISTANT_IMPLEMENTATION_REPORT.md` | This report |

## Decisions

| Decision | Reason |
| --- | --- |
| Load the panel on first use | Visitors who never open the assistant download only the button |
| Keep the panel mounted but hidden after closing | Preserves the conversation without browser storage |
| Use CSS transitions instead of GSAP or Framer Motion | The effects are simple, so an animation library would only add JavaScript |
| Build answers from `professional-profile.json` | Editing the profile updates the answers |
| Give the interface one `AiClient` contract | The mock can be replaced without changing any component |
| Lift the launcher at the top and end of the page | It would otherwise cover "Explore my work" and the last footer link |

## Problems found and fixed during testing

- **Retry could not work after a failed download.** The bundler remembers a failed panel download. The launcher now offers a page reload, and only reloads once the site is reachable, so an offline visitor keeps the page.
- **Panel styles loaded with every page.** They were split from the launcher's styles and now load with the panel.
- **The title wrapped at 320px.** It now stays on one line.
- **The Copy button was a small touch target on wide touch screens.** It is now at least 44px on touch devices.

## Verification

Browser checks used headless Chrome against the development server and exported production builds.

| Check | Result |
| --- | --- |
| `npm run lint` | Pass: 0 errors. The 4 warnings are in `.github/` and existed before |
| `npm run typecheck` | Pass |
| `npm test` | 15 of 15 pass, 11 of them new |
| `npm run cv:validate`, `npm run engineering:validate` | Pass |
| `npm run build`, flag unset and flag `true` | Pass. No assistant markup when unset |
| Chat behaviour | 40 of 40 pass |
| Existing site behaviour | 31 of 31 pass |
| Comparison with the original site | 18 of 18 full-page screenshots identical |

**Chat behaviour** covered opening, closing, minimising and restoring; sending, suggested questions and follow-ups; streaming, stopping and retrying; clearing; duplicate and empty submissions; the 500-character limit; copying; all five error states; scroll position; keyboard use and focus; and the small-screen layout.

**Existing site behaviour** covered the 3D hero, project carousel and viewer, desktop and mobile navigation, all five downloads, page metadata, layout shift and a failed panel download.

**The comparison** covered the homepage, the engineering index and the TradeFlow study at 320, 375, 768, 1024, 1440 and 1920px. It compared the original build with the flag-off build, and with the flag-on build after hiding the launcher. Reduced-motion mode was used so that animation could not cause differences; animations were checked separately.

The open panel was also captured at those six widths and at 844 x 390 (a phone on its side), with no horizontal overflow.

**Page weight:** the first page load grows by about 2 KB gzipped, whether the flag is on or off.

The HTTP client sample in `docs/AI_ASSISTANT.md` was type-checked and run against a local stand-in server. It has not been run against the real backend.

## Not tested

- Safari and Firefox.
- Physical phones and tablets. The on-screen keyboard was only simulated.
- A real screen reader. Labels, focus and announcement text were checked in the page itself.
- Live hosting on GitHub Pages or Vercel. The exported files were served locally.

The browser check scripts are not in the repository, because they need a browser automation dependency that the project does not have.

## Before enabling it on the live site

1. Try it on a physical phone, especially typing with the keyboard open.
2. Decide whether visitors should see a demo, or whether to wait for the backend.
3. Set `NEXT_PUBLIC_AI_ASSISTANT_ENABLED=true` in the build environment and rebuild.

Connecting the backend also needs the server-side protections listed in `docs/AI_ASSISTANT.md`, and a notice that messages are sent to a server.
