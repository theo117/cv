import { type RefObject, useEffect, useRef, useState } from "react";
import gsap from "gsap";

const motionQuery = "(prefers-reduced-motion: no-preference)";
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));

/** How far the pointer must travel before a press counts as a drag, in pixels. */
const DRAG_THRESHOLD = 6;
/** Spring stiffness; damping is set so that the ring settles without overshooting. */
const STIFFNESS = 46;

/** How far the front card turns with the scroll before the next one takes over, in cards. */
const PLAY = .24;

type Controls = {
  /** Turn by a number of cards. */
  turn: (cards: number) => void;
  /** Bring a project, or one exact card, to the front. */
  show: (card: number, exact?: boolean) => void;
};

/**
 * Turns the project ring. Position is measured in cards: 0 has the first card in
 * front, 1 the second. The ring is pinned while the page scrolls through one
 * stretch per project. Dragging, the buttons and tabbing to a card add an offset
 * to that, so scrolling always carries on from the card in front.
 *
 * The ring holds every project more than once, so that it has enough cards to
 * read as a ring. Positions that differ by `count` therefore look the same.
 */
export function useProjectRing(root: RefObject<HTMLDivElement | null>, count: number) {
  const [active, setActive] = useState(0);
  const controls = useRef<Controls>({ turn: () => {}, show: () => {} });

  useEffect(() => {
    const track = root.current!.querySelector<HTMLElement>(".project-orbit-track")!;
    const pin = track.querySelector<HTMLElement>(".project-orbit-pin")!;
    const media = gsap.matchMedia();
    media.add(motionQuery, () => {
      const stage = root.current!.querySelector<HTMLElement>(".project-orbit-stage")!;
      const ring = stage.querySelector<HTMLElement>(".project-orbit-ring")!;
      const cells = Array.from(ring.querySelectorAll<HTMLElement>(".project-orbit-cell"));
      const angle = 360 / cells.length;
      const opening = { spread: 0 };
      let position = 0;
      let target = 0;
      let velocity = 0;
      let offset = 0;
      let visible = false;
      let radius = 0;
      let front = 0;
      const pointer = { x: 0, y: 0 };
      const tilt = { x: 0, y: 0 };
      let drag: { id: number; startX: number; startPosition: number; lastX: number; lastTime: number; speed: number; moved: boolean } | null = null;

      const measure = () => { radius = ring.offsetWidth / 2 / Math.tan(Math.PI / cells.length) * 1.14; };

      /** Scroll through the track, from -.5 to count - .5, so each project has an equal share. */
      const scrolled = () => {
        const travelled = pin.getBoundingClientRect().top - track.getBoundingClientRect().top;
        return travelled / Math.max(1, track.offsetHeight - pin.offsetHeight) * count - .5;
      };
      const scrolledCard = () => clamp(Math.round(scrolled()), 0, count - 1);
      /** The card in front by scrolling, turned a little to show that the page is moving. */
      const scrollPosition = () => {
        const card = scrolledCard();
        return card + clamp(scrolled() - card, card ? -.5 : 0, card < count - 1 ? .5 : 0) * PLAY;
      };
      /** Bring a card to the front, and let scrolling continue from there. */
      const goTo = (card: number) => { offset = card - scrolledCard(); };

      const render = () => {
        // Leans into a fast turn, and follows the pointer slightly.
        const lean = clamp(velocity * .9, -5, 5);
        const pitch = -5 - tilt.y * 3;
        const size = radius * (.45 + .55 * opening.spread);
        const lift = radius * Math.sin(pitch * Math.PI / 180);
        const turn = -(position - (1 - opening.spread) * 1.6) * angle + tilt.x * 4;
        ring.style.transform = `translate(-50%, -50%) translate3d(0, ${lift.toFixed(1)}px, ${(-size).toFixed(1)}px) rotateZ(${lean.toFixed(2)}deg) rotateX(${pitch.toFixed(2)}deg) rotateY(${turn.toFixed(3)}deg)`;
        ring.style.opacity = opening.spread.toFixed(3);
        cells.forEach((cell, index) => {
          const facing = Math.cos((index * angle + turn) * Math.PI / 180);
          cell.style.transform = `rotateY(${index * angle}deg) translateZ(${size.toFixed(1)}px)`;
          // Cards sink into the dark as they turn away.
          cell.style.setProperty("--shade", clamp((1 - facing) * 1.15, 0, .86).toFixed(3));
        });
        const nearest = ((Math.round(position) % count) + count) % count;
        if (nearest !== front) setActive(front = nearest);
      };

      const tick = (_time: number, elapsed: number) => {
        const delta = Math.min(elapsed / 1000, .05);
        if (!drag?.moved) {
          target = scrollPosition() + offset;
          // Two half steps keep the spring stable at low frame rates.
          for (let step = 0; step < 2; step += 1) {
            velocity += ((target - position) * STIFFNESS - velocity * 2 * Math.sqrt(STIFFNESS)) * delta / 2;
            position += velocity * delta / 2;
          }
        }
        tilt.x += (pointer.x - tilt.x) * (1 - Math.exp(-delta * 5));
        tilt.y += (pointer.y - tilt.y) * (1 - Math.exp(-delta * 5));
        render();
      };

      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting === visible) return;
        visible = entry.isIntersecting;
        if (visible) {
          // Start from the nearest equivalent position, not from where it was left.
          position = target = scrollPosition() + offset;
          velocity = 0;
          gsap.ticker.add(tick);
        } else {
          gsap.ticker.remove(tick);
        }
      });
      const entrance = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        entrance.disconnect();
        gsap.to(opening, { spread: 1, duration: 1.5, ease: "power3.out" });
      }, { threshold: .2 });
      const resize = new ResizeObserver(() => { measure(); render(); });

      const down = (event: PointerEvent) => {
        if (event.button !== 0 || !event.isPrimary) return;
        drag = { id: event.pointerId, startX: event.clientX, startPosition: position, lastX: event.clientX, lastTime: event.timeStamp, speed: 0, moved: false };
      };
      const move = (event: PointerEvent) => {
        if (event.pointerType === "mouse") {
          const bounds = stage.getBoundingClientRect();
          pointer.x = clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1);
          pointer.y = clamp((event.clientY - bounds.top) / bounds.height * 2 - 1, -1, 1);
        }
        if (!drag || event.pointerId !== drag.id) return;
        if (!drag.moved) {
          if (Math.abs(event.clientX - drag.startX) < DRAG_THRESHOLD) return;
          drag.moved = true;
          drag.startX = event.clientX;
          drag.startPosition = position;
          stage.setPointerCapture(event.pointerId);
          stage.dataset.dragging = "true";
        }
        const cards = 1 / (ring.offsetWidth * .8);
        const seconds = Math.max(event.timeStamp - drag.lastTime, 1) / 1000;
        drag.speed += ((drag.lastX - event.clientX) * cards / seconds - drag.speed) * .35;
        drag.lastX = event.clientX;
        drag.lastTime = event.timeStamp;
        position = drag.startPosition + (drag.startX - event.clientX) * cards;
        velocity = drag.speed;
      };
      const release = (event: PointerEvent) => {
        if (!drag || event.pointerId !== drag.id) return;
        if (drag.moved) {
          // A pause before letting go means the visitor has finished aiming.
          velocity = event.timeStamp - drag.lastTime > 80 ? 0 : clamp(drag.speed, -8, 8);
          goTo(Math.round(position + clamp(velocity * .22, -2, 2)));
          delete stage.dataset.dragging;
          // The click that ends a drag must not open the card underneath it.
          const swallow = (click: MouseEvent) => { click.preventDefault(); click.stopPropagation(); };
          window.addEventListener("click", swallow, { capture: true, once: true });
          setTimeout(() => window.removeEventListener("click", swallow, { capture: true }));
        }
        drag = null;
      };
      const leave = () => { pointer.x = pointer.y = 0; };
      const noNativeDrag = (event: Event) => event.preventDefault();
      const focus = (event: FocusEvent) => {
        const cell = event.target as HTMLElement;
        const index = cells.indexOf(cell);
        if (index >= 0 && cell.matches(":focus-visible")) controls.current.show(index, true);
      };

      controls.current = {
        turn(cards) {
          goTo(Math.round(target) + cards);
        },
        show(card, exact = false) {
          const period = exact ? cells.length : count;
          goTo(card + Math.round((position - card) / period) * period);
        },
      };

      measure();
      render();
      observer.observe(stage);
      entrance.observe(stage);
      resize.observe(ring);
      stage.addEventListener("pointerdown", down);
      stage.addEventListener("pointermove", move);
      stage.addEventListener("pointerup", release);
      stage.addEventListener("pointercancel", release);
      stage.addEventListener("pointerleave", leave);
      stage.addEventListener("dragstart", noNativeDrag);
      stage.addEventListener("focusin", focus);
      return () => {
        controls.current = { turn: () => {}, show: () => {} };
        gsap.ticker.remove(tick);
        gsap.killTweensOf(opening);
        observer.disconnect();
        entrance.disconnect();
        resize.disconnect();
        stage.removeEventListener("pointerdown", down);
        stage.removeEventListener("pointermove", move);
        stage.removeEventListener("pointerup", release);
        stage.removeEventListener("pointercancel", release);
        stage.removeEventListener("pointerleave", leave);
        stage.removeEventListener("dragstart", noNativeDrag);
        stage.removeEventListener("focusin", focus);
        delete stage.dataset.dragging;
        ring.removeAttribute("style");
        cells.forEach(cell => cell.removeAttribute("style"));
      };
    });
    return () => media.revert();
  }, [root, count]);

  return { active, controls };
}
