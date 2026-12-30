import { type RefObject, useEffect, useRef } from "react";
import gsap from "gsap";
import { layers, sceneFrame } from "./request-scene.data";

/** One reversible timeline. The stack and all the actions inside its windows
 * share the same playhead, even on a fast scroll or a restored page. */
export function useRequestScene(root: RefObject<HTMLDivElement | null>, paused: boolean) {
  const pausedRef = useRef(paused);
  useEffect(() => { pausedRef.current = paused; }, [paused]);

  useEffect(() => {
    const scene = root.current!;
    const sequence = scene.closest<HTMLElement>(".hero-sequence")!;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const find = (name: string) => scene.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
      const all = (name: string) => scene.querySelectorAll<HTMLElement>(`[data-part="${name}"]`);
      const view = find("view");
      const world = find("world");
      const panels = layers.map(find);
      const nodes = all("node");
      const story = gsap.timeline({ paused: true, defaults: { ease: "power2.inOut" } });
      const caption = (index: number, start: number, end: number) => {
        const text = all("caption")[index];
        story.fromTo(text, { x: -22, opacity: 0 }, { x: 0, opacity: 1, duration: 5 }, start)
          .fromTo(text.firstElementChild, { opacity: 0, x: -18 }, { opacity: 1, x: 0, duration: 4 }, start + 2)
          .to(text, { opacity: 0, x: 20, duration: 4 }, end)
          .to(nodes[index], { backgroundColor: "#1b2631", color: "#edf2f3", duration: 3 }, start);
      };
      story.to([find("labels"), find("board")], { opacity: 0, duration: 7 }, 2)
        .to(find("route"), { opacity: 1, duration: 4 }, 12)
        .to(find("signal"), { scaleX: .5, duration: 10 }, 26)
        .to(find("signal"), { scaleX: 1, duration: 10 }, 52)
        .to(find("signal"), { scaleX: 0, duration: 10 }, 76)
        .to(find("route"), { opacity: 0, duration: 4 }, 84);

      caption(0, 12, 28);
      story.fromTo(find("cursor"), { xPercent: 350, yPercent: -170, opacity: 0 },
        { xPercent: 0, yPercent: 0, opacity: 1, duration: 6 }, 15)
        .to(find("submit"), { scale: .9, duration: 1.2, repeat: 1, yoyo: true }, 21)
        .to(find("cursor"), { opacity: 0, duration: 2 }, 23)
        .fromTo(find("request"), { x: -12, opacity: 0 }, { x: 0, opacity: 1, duration: 3 }, 23);

      caption(1, 35, 54);
      story.to(find("handler"), { opacity: 1, duration: 4 }, 37)
        .fromTo(all("check"), { x: 12 }, { opacity: 1, x: 0, duration: 3, stagger: 3.6 }, 40)
        .fromTo(scene.querySelectorAll('[data-part="check"] svg'), { scale: 0, rotation: -45 },
          { scale: 1, rotation: 0, duration: 3, stagger: 3.6, ease: "back.out(2)" }, 41);

      caption(2, 61, 78);
      story.fromTo(find("row"), { transformOrigin: "left", scaleX: 0 },
        { opacity: 1, scaleX: 1, duration: 5 }, 65)
        .fromTo(find("row").children, { opacity: 0, yPercent: -40 }, { opacity: 1, yPercent: 0, duration: 2, stagger: 1 }, 69)
        .set(find("request"), { opacity: 0 }, 80)
        .fromTo(find("response"), { scale: .8, opacity: 0 }, { scale: 1, opacity: 1, duration: 5, ease: "back.out(2)" }, 90)
        .set({}, {}, 100);

      const pointer = { x: 0, y: 0 };
      const tilt = { x: 0, y: 0 };
      const scrolled = () => {
        const range = sequence.offsetHeight - scene.offsetHeight;
        return gsap.utils.clamp(0, 1, -sequence.getBoundingClientRect().top / Math.max(1, range));
      };
      let progress = scrolled();
      const render = () => {
        story.progress(progress);
        scene.toggleAttribute("data-focused", progress >= .09);
        const { focus, finish, pitch, yaw, roll, panels: poses } = sceneFrame(progress * 100);
        const scale = `calc(var(--rest) * ${1 - focus} + ${focus - finish} + var(--end) * ${finish})`;
        const shift = `calc(var(--home) * ${1 - focus} + var(--stage) * ${focus - finish})`;
        view.style.transform = `translate(-50%, -50%) translateX(${shift}) scale(${scale})`;
        world.style.transform = `rotateX(${pitch - tilt.y * 3}deg) rotateY(${yaw + tilt.x * 4}deg) rotateZ(${roll}deg)`;
        poses.forEach(({ transform, opacity }, index) => {
          panels[index].style.transform = transform;
          panels[index].style.opacity = String(opacity);
        });
        sequence.style.setProperty("--scene-progress", progress.toFixed(4));
      };
      const tick = (_time: number, elapsed: number) => {
        if (pausedRef.current) return;
        const delta = Math.min(elapsed / 1000, .08);
        const target = scrolled();
        if (progress === target && tilt.x === pointer.x && tilt.y === pointer.y) return;
        const follow = (a: number, b: number, speed: number) =>
          Math.abs(a - b) < .0001 ? b : b + (a - b) * Math.exp(-speed * delta);
        progress = follow(progress, target, 12);
        tilt.x = follow(tilt.x, pointer.x, 6);
        tilt.y = follow(tilt.y, pointer.y, 6);
        render();
      };
      const move = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        pointer.x = event.clientX / window.innerWidth * 2 - 1;
        pointer.y = event.clientY / window.innerHeight * 2 - 1;
      };
      const leave = () => { pointer.x = pointer.y = 0; };
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) gsap.ticker.add(tick);
        else gsap.ticker.remove(tick);
        scene.toggleAttribute("data-offscreen", !entry.isIntersecting);
      });
      render();
      observer.observe(scene);
      window.addEventListener("pointermove", move, { passive: true });
      document.documentElement.addEventListener("pointerleave", leave);
      return () => {
        observer.disconnect();
        gsap.ticker.remove(tick);
        window.removeEventListener("pointermove", move);
        document.documentElement.removeEventListener("pointerleave", leave);
        sequence.style.removeProperty("--scene-progress");
        scene.removeAttribute("data-offscreen");
        scene.removeAttribute("data-focused");
        view.style.removeProperty("transform");
        world.style.removeProperty("transform");
        sceneFrame(0).panels.forEach(({ transform }, index) => {
          panels[index].style.transform = transform;
          panels[index].style.removeProperty("opacity");
        });
      };
    });
    return () => media.revert();
  }, [root]);
}
