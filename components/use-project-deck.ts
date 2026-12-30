import { type RefObject, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { cardDistance, cardPose } from "./project-deck.data";

const motionQuery = "(prefers-reduced-motion: no-preference)";
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));

/** How far the pointer must travel before a press counts as a drag, in pixels. */
const DRAG_THRESHOLD = 6;
/** A short, slightly underdamped catch when a card is released. */
const STIFFNESS = 150;
const DAMPING = 21;

type Controls = {
  turn: (cards: number) => void;
  show: (card: number) => void;
};

/** Scroll advances a fan of cards. Buttons, focus and dragging offset its
 * position without ever changing the document's scroll position. */
export function useProjectDeck(root: RefObject<HTMLDivElement | null>, count: number) {
  const [active, setActive] = useState(0);
  const controls = useRef<Controls>({ turn: () => {}, show: () => {} });

  useEffect(() => {
    const track = root.current!.querySelector<HTMLElement>(".project-orbit-track")!;
    const pin = track.querySelector<HTMLElement>(".project-orbit-pin")!;
    const media = gsap.matchMedia();
    media.add(motionQuery, () => {
      const stage = root.current!.querySelector<HTMLElement>(".project-orbit-stage")!;
      const deck = stage.querySelector<HTMLElement>(".project-orbit-deck")!;
      const cells = Array.from(deck.querySelectorAll<HTMLElement>(".project-orbit-cell"));
      const opening = { spread: 0 };
      let position = 0;
      let target = 0;
      let velocity = 0;
      let offset = 0;
      let handoff = 0;
      let visible = false;
      let front = -1;
      const pointer = { x: 0, y: 0 };
      const tilt = { x: 0, y: 0 };
      let drag: { id: number; startX: number; startPosition: number; lastX: number; lastTime: number; speed: number; moved: boolean } | null = null;

      // Give each project a short rest in the centre of its stretch of scroll.
      const scrolled = () => {
        const travelled = pin.getBoundingClientRect().top - track.getBoundingClientRect().top;
        const raw = travelled / Math.max(1, track.offsetHeight - pin.offsetHeight) * count - .5;
        const card = clamp(Math.floor(raw), 0, count - 1);
        const t = clamp((raw - card - .2) / .6, 0, 1);
        return Math.min(count - 1, card + t * t * (3 - 2 * t));
      };
      // A press in the middle of a transition still selects a whole card.
      // Blend out that fractional correction as scrolling reaches the next rest.
      const scrollTarget = () => {
        const scroll = scrolled();
        const correction = Math.round(handoff) - handoff;
        const remaining = Math.max(0, Math.abs(correction) - Math.abs(scroll - handoff));
        return scroll + offset + Math.sign(correction) * remaining;
      };
      const goTo = (card: number) => {
        handoff = scrolled();
        offset = card - Math.round(handoff);
        target = card;
      };

      const render = () => {
        const { spread } = opening;
        const lean = clamp(velocity * .75, -4, 4);
        deck.style.transform = `translate(-50%, -50%) rotateX(${-tilt.y * 3}deg) rotateY(${tilt.x * 4}deg)`;
        cells.forEach((cell, index) => {
          const distance = cardDistance(index, position, count);
          const pose = cardPose(distance, spread);
          cell.style.transform = `translate(${pose.x}%, ${pose.y}%) rotate(${pose.rotation - lean}deg) scale(${pose.scale})`;
          cell.style.zIndex = String(100 - Math.round(Math.abs(distance) * 40));
          cell.style.opacity = String(pose.opacity);
          cell.style.pointerEvents = pose.opacity > .2 ? "" : "none";
          cell.style.setProperty("--shade", String(pose.shade));
        });
        const nearest = ((Math.round(position) % count) + count) % count;
        if (nearest !== front) setActive(front = nearest);
      };

      let lastSpread = -1;
      const tick = (_time: number, elapsed: number) => {
        const delta = Math.min(elapsed / 1000, .05);
        if (!drag?.moved) {
          target = scrollTarget();
          if (Math.abs(target - position) < .0001 && Math.abs(velocity) < .001 &&
              Math.abs(pointer.x - tilt.x) < .001 && Math.abs(pointer.y - tilt.y) < .001 &&
              lastSpread === opening.spread) return;
          // Two half steps keep the spring stable at low frame rates.
          for (let step = 0; step < 2; step += 1) {
            velocity += ((target - position) * STIFFNESS - velocity * DAMPING) * delta / 2;
            position += velocity * delta / 2;
          }
        }
        lastSpread = opening.spread;
        tilt.x += (pointer.x - tilt.x) * (1 - Math.exp(-delta * 5));
        tilt.y += (pointer.y - tilt.y) * (1 - Math.exp(-delta * 5));
        render();
      };

      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting === visible) return;
        visible = entry.isIntersecting;
        if (visible) {
          // Start from the nearest equivalent position, not from where it was left.
          position = target = scrollTarget();
          velocity = 0;
          render();
          gsap.ticker.add(tick);
        } else {
          gsap.ticker.remove(tick);
        }
      });
      const entrance = new IntersectionObserver(([entry]) => {
        if (entry.intersectionRatio < .2) return;
        entrance.disconnect();
        gsap.to(opening, { spread: 1, duration: .9, ease: "power3.inOut" });
      }, { threshold: .2 });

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
        const cards = 1 / (deck.offsetWidth * .72);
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
        if (index >= 0 && cell.matches(":focus-visible")) controls.current.show(index);
      };

      controls.current = {
        turn(cards) {
          goTo(Math.round(target) + cards);
        },
        show(card) {
          goTo(position + cardDistance(card, position, count));
        },
      };

      render();
      observer.observe(stage);
      entrance.observe(stage);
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
        stage.removeEventListener("pointerdown", down);
        stage.removeEventListener("pointermove", move);
        stage.removeEventListener("pointerup", release);
        stage.removeEventListener("pointercancel", release);
        stage.removeEventListener("pointerleave", leave);
        stage.removeEventListener("dragstart", noNativeDrag);
        stage.removeEventListener("focusin", focus);
        delete stage.dataset.dragging;
        deck.removeAttribute("style");
        cells.forEach(cell => cell.removeAttribute("style"));
      };
    });
    return () => media.revert();
  }, [root, count]);

  return { active, controls };
}
