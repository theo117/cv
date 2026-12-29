# Portfolio design direction

Audience: recruiters, engineering teams, and potential clients.
Direction: show what Theodore Nelson builds. The opening follows one real request
through one of his own projects; the rest is CV facts, project evidence and contact
details.

## The opening scene

As the page scrolls, a request to add a member travels from the browser, through the
ChurchFlow Spring Boot API, to PostgreSQL and back. Everything in it is first-party
HTML and CSS 3D transforms, driven by GSAP, which the project ring already uses. It
loads no models, textures or extra libraries.

| File | Responsibility |
| --- | --- |
| `components/request-scene.tsx` | The three panels, captions and pause button |
| `components/request-scene.data.ts` | Where the panels stand, and the camera |
| `components/use-request-scene.ts` | The story, as one timeline set by scroll position |
| `components/request-scene.module.css` | Appearance and screen sizes |

The endpoint, method, checks and table columns are shortened from ChurchFlow's
`MemberController`, `SecurityConfig`, `MemberService` and `V1__Create_schema.sql`.
Keep them in step with that repository. Its screens are plain JavaScript, so the first
panel says "Browser", not React. The people shown are invented.

It replaced a scene adapted from igloo.inc, which was another studio's work.

## Presentation

- Silver-grey mist with dark panels for the opening. Main CV content retains near-black
  #080c0f, white #edf2f3, and the ice-blue #b6dce5 accent.
- Self-hosted Geist and Geist Mono remain the HTML typography.
- Keep the actual project videos and screenshots in a staggered gallery,
  followed by experience, capabilities, education, and direct contact links.
- Preserve page routes, section IDs, navigation labels, metadata, credentials,
  CV downloads, all employment facts, and clinician-review boundaries.
- Do not invent achievements, metrics, or experience claims.

## Motion and fallbacks

Native sticky positioning holds the opening for 340svh and the project ring for 45svh
per project. Ordinary document scroll drives both. There are no wheel/touch interception
or automatic-scroll handlers, and the work link bypasses the opening. CSS sets both
heights, so nothing moves while the page loads.

The scene stops drawing when it is off screen. Pause freezes it. The first view is
ordinary markup: with reduced motion it stays as a still picture of the finished
request, and without JavaScript the pinned interval is removed too.

The project ring (`components/use-project-ring.ts`) rests on whole projects. Dragging,
swiping, its buttons or keyboard focus change the card in front, and scrolling carries on
from there. It holds each project twice so that eight cards read as a ring; the second
set is hidden from assistive technology. Reduced motion gets a plain sideways list, or
on small screens the project list alone.

Sections fade in once their top edge is a tenth of the window above the bottom. Anything
on screen when the page loads, or already scrolled past, is never hidden.
