import { type RefObject, useEffect, useRef } from "react";
import gsap from "gsap";
import { type Camera, mist, nearness, opening, places, worldTransform } from "./request-scene.data";

const motionQuery = "(prefers-reduced-motion: no-preference)";
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));

/** How quickly the scene catches up with the scroll position. Higher is tighter. */
const FOLLOW = 9;

/**
 * Plays the opening scene from the page's scroll position. The story is one
 * paused GSAP timeline, 100 units long: scrolling sets how much of it has
 * happened, so scrolling back rewinds it.
 */
export function useRequestScene(root: RefObject<HTMLDivElement | null>, paused: boolean) {
  const pausedRef = useRef(paused);
  useEffect(() => { pausedRef.current = paused; }, [paused]);

  useEffect(() => {
    const scene = root.current!;
    const sequence = scene.closest<HTMLElement>(".hero-sequence")!;
    const media = gsap.matchMedia();

    media.add(motionQuery, () => {
      const find = (name: string) => scene.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
      const all = (name: string) => scene.querySelectorAll<HTMLElement>(`[data-part="${name}"]`);
      const world = find("world");
      const panels = Object.entries(places).map(([name, place]) => ({ place, element: find(name) }));
      const camera: Camera = { ...opening };
      /** 1 leaves only the browser, to make room for the closing words. */
      const others = { hidden: 0 };

      const story = gsap.timeline({ paused: true, defaults: { ease: "sine.inOut" } });
      const look = (place: { x: number; z: number }, view: Partial<Camera>, start: number, duration: number) =>
        story.to(camera, { x: place.x, z: place.z, distance: .12, tilt: -2, lift: 0, intro: 0, ...view, duration }, start);
      const caption = (step: number, start: number, end: number) => {
        story.fromTo(all("caption")[step], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 4 }, start);
        story.to(all("caption")[step], { opacity: 0, y: -24, duration: 3 }, end);
      };
      /** Sends the light along a link: 1 is towards the database, -1 is back. */
      const send = (name: string, direction: 1 | -1, start: number, duration: number) =>
        story.fromTo(find(name), { xPercent: -100 * direction }, { xPercent: 100 * direction, duration, ease: "none", immediateRender: false }, start);

      // 1. The browser sends the form.
      look(places.browser, { turn: 7 }, 3, 15);
      caption(0, 13, 28);
      story.to(find("submit"), { scale: .94, duration: 1.5, yoyo: true, repeat: 1 }, 21)
        .to(find("request"), { opacity: 1, duration: 2 }, 23);
      send("to-api", 1, 25, 14);

      // 2. The API checks it.
      look(places.api, { turn: -7 }, 28, 13);
      caption(1, 38, 55);
      story.to(find("handler"), { opacity: 1, duration: 2 }, 40)
        .to(all("check"), { opacity: 1, duration: 2, stagger: 3.5 }, 42);
      send("to-database", 1, 53, 13);

      // 3. The database saves it.
      look(places.database, { turn: 7 }, 55, 13);
      caption(2, 65, 78);
      story.fromTo(find("row"), { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 3 }, 68);

      // 4. The answer travels back, past the API, to the browser.
      send("to-database", -1, 76, 8);
      send("to-api", -1, 81, 9);
      look(places.browser, { turn: 0, distance: .3, shift: 0 }, 78, 14);
      story.to(find("request"), { opacity: 0, duration: 1 }, 88)
        .to(find("response"), { opacity: 1, duration: 2 }, 89)
        .to(others, { hidden: 1, duration: 5 }, 86)
        .to(all("link"), { opacity: 0, duration: 3 }, 89)
        .set({}, {}, 100);

      let visible = false;
      let progress = 0;
      let time = 0;
      const pointer = { x: 0, y: 0 };
      const sway = { x: 0, y: 0 };

      const scrolled = () => {
        const bounds = sequence.getBoundingClientRect();
        return clamp(-bounds.top / Math.max(1, bounds.height - window.innerHeight), 0, 1);
      };

      const render = () => {
        story.progress(progress);
        const view = {
          ...camera,
          turn: camera.turn + sway.x * 3 + Math.sin(time * .5) * .9,
          tilt: camera.tilt - sway.y * 1.6 + Math.sin(time * .37) * .4,
        };
        world.style.transform = worldTransform(view);
        panels.forEach(({ element, place }) => {
          const present = place === places.browser ? 1 : 1 - others.hidden;
          const near = nearness(place, view);
          element.style.setProperty("--mist", mist(near));
          // A panel clears out of the way as the camera passes it.
          element.style.opacity = (present * clamp(1 - (near + .04) * 3.2, 0, 1)).toFixed(3);
        });
        sequence.style.setProperty("--scene-progress", progress.toFixed(4));
      };

      const tick = (_time: number, elapsed: number) => {
        if (pausedRef.current) return;
        const delta = Math.min(elapsed / 1000, .08);
        time += delta;
        progress += (scrolled() - progress) * (1 - Math.exp(-delta * FOLLOW));
        sway.x += (pointer.x - sway.x) * (1 - Math.exp(-delta * 4));
        sway.y += (pointer.y - sway.y) * (1 - Math.exp(-delta * 4));
        render();
      };

      const move = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        pointer.x = event.clientX / window.innerWidth * 2 - 1;
        pointer.y = event.clientY / window.innerHeight * 2 - 1;
      };
      // Nothing is drawn while the scene is off screen.
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting === visible) return;
        visible = entry.isIntersecting;
        if (visible) gsap.ticker.add(tick);
        else gsap.ticker.remove(tick);
      });

      progress = scrolled();
      render();
      observer.observe(scene);
      window.addEventListener("pointermove", move, { passive: true });
      return () => {
        observer.disconnect();
        gsap.ticker.remove(tick);
        window.removeEventListener("pointermove", move);
        sequence.style.removeProperty("--scene-progress");
        world.style.transform = worldTransform(opening);
        panels.forEach(({ element, place }) => {
          element.style.setProperty("--mist", mist(nearness(place, opening)));
          element.style.removeProperty("opacity");
        });
      };
    });
    return () => media.revert();
  }, [root]);
}
