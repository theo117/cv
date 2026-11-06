"use client";

import Image from "next/image";
import { type ReactNode, useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

type OrbitProject = {
  number: string;
  name: string;
  image: string;
};

/** Scroll-driven perspective gallery inspired by the supplied Imersion reference. */
export default function ProjectOrbit({ projects, children }: { projects: readonly OrbitProject[]; children: ReactNode }) {
  const scene = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = scene.current!;
    const dialog = root.querySelector<HTMLDialogElement>("dialog")!;
    const panels = Array.from(dialog.querySelectorAll<HTMLElement>("[data-project-panel]"));
    const cells = Array.from(root.querySelectorAll<HTMLElement>(".project-orbit-cell"));
    const selectors = Array.from(dialog.querySelectorAll<HTMLButtonElement>("[data-select-project]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let selected = -1;
    let requested = -1;
    let closing = false;
    let opener: HTMLElement | null = null;
    let previousOverflow = "";
    let reveal: gsap.core.Timeline | undefined;
    let focusRing: ((index: number) => void) | undefined;
    let restoreRing: (() => void) | undefined;
    const media = gsap.matchMedia();
    media.add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
      const ring = root.querySelector<HTMLElement>(".project-orbit-ring")!;
      const driver = { angle: 40 };
      let scrollAngle = 40;
      const position = () => {
        const radius = Math.max(240, ring.offsetWidth / 2 / Math.tan(Math.PI / Math.max(cells.length, 4)) * 1.85);
        cells.forEach((cell, index) => {
          cell.style.transform = `rotateY(${index * 360 / cells.length}deg) translateZ(${radius}px)`;
        });
        gsap.set(ring, { xPercent: -50, yPercent: -50, z: -radius, rotationX: 4, rotationZ: 3 });
      };
      position();
      const render = () => { gsap.set(ring, { rotationY: driver.angle }); };
      render();
      const follow = () => gsap.to(driver, { angle: scrollAngle, duration: 1.2, ease: "power3.out", overwrite: true, onUpdate: render });
      const trigger = ScrollTrigger.create({
        trigger: root, start: "top bottom", end: "bottom top",
        onRefreshInit: position,
        onUpdate: self => {
          scrollAngle = 40 - self.progress * 300;
          if (!dialog.open && !root.contains(document.activeElement)) follow();
        },
      });
      focusRing = index => {
        const base = -index * 360 / cells.length;
        const nearest = base + Math.round((driver.angle - base) / 360) * 360;
        gsap.to(driver, { angle: nearest, duration: 1.45, ease: "power3.out", overwrite: true, onUpdate: render });
      };
      restoreRing = () => { follow(); };
      return () => {
        trigger.kill();

        gsap.killTweensOf(driver);
        gsap.set(ring, { clearProps: "all" });
        cells.forEach(cell => cell.style.removeProperty("transform"));
        focusRing = undefined;
        restoreRing = undefined;
      };
    });
    const pauseVideos = () => dialog.querySelectorAll("video").forEach(video => video.pause());
    const enter = (index: number) => {
      selected = index;
      panels.forEach((panel, i) => { panel.hidden = i !== index; panel.inert = i !== index; });
      selectors.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
      dialog.setAttribute("aria-labelledby", `viewer-${projects[index].number}-title`);
      const panel = panels[index];
      panel.querySelector("h3")!.id = `viewer-${projects[index].number}-title`;
      const title = panel.querySelector("h3");
      const description = panel.querySelector(".project-summary");
      const details = panel.querySelectorAll(".project-facts > div, .stack-label, .tags li, .project-links a");
      const image = panel.querySelector(".project-visual");
      gsap.set(panel, { opacity: 1, y: 0 });
      reveal = gsap.timeline();
      if (reduced.matches) {
        gsap.set([title, description, image, ...details], { clearProps: "all" });
        reveal.fromTo(panel, { opacity: 0 }, { opacity: 1, duration: .15 });
      } else {
        reveal.fromTo(title, { opacity: 0, y: 25 }, { opacity: 1, y: 0, duration: .9, ease: "power3.out" }, .1)
          .fromTo(description, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .8, ease: "power3.out" }, .25)
          .fromTo(details, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .65, stagger: .1, ease: "power3.out" }, .35)
          .fromTo(image, { opacity: 0, scale: .96 }, { opacity: 1, scale: 1, duration: 1.2, ease: "power3.out" }, .18);
      }
      dialog.querySelector<HTMLElement>(".project-viewer-content")!.scrollTop = 0;
    };
    const select = (index: number) => {
      if (closing || (requested === index && dialog.open)) return;
      requested = index;
      focusRing?.(index);
      gsap.to(cells, { opacity: i => i === index ? 1 : .22, duration: reduced.matches ? .15 : .65, overwrite: true });
      reveal?.kill();
      if (!dialog.open) {
        opener = document.activeElement as HTMLElement;
        previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        dialog.classList.remove("is-closing");
        dialog.showModal();
        gsap.fromTo(dialog, { opacity: 0 }, { opacity: 1, duration: reduced.matches ? .15 : .65, overwrite: true });
        enter(index);
      } else {
        pauseVideos();
        panels[selected].inert = true;
        // Cancel the previous exit and read the latest requested selection at completion.
        reveal = gsap.timeline({ onComplete: () => enter(requested) })
          .to(panels[selected], { opacity: 0, y: reduced.matches ? 0 : 12, duration: reduced.matches ? .1 : .32, ease: "power2.in" });
      }
    };
    const close = () => {
      if (closing || !dialog.open) return;
      closing = true;
      dialog.classList.add("is-closing");
      reveal?.kill();
      pauseVideos();
      panels[selected].inert = true;
      gsap.killTweensOf(dialog);
      reveal = gsap.timeline({ onComplete: () => {
        dialog.close();
        panels.forEach(panel => { panel.hidden = true; });
        document.body.style.overflow = previousOverflow;
        requested = selected = -1;
        closing = false;
        opener?.focus({ preventScroll: true });
        restoreRing?.();
      } }).to(dialog, { opacity: 0, duration: reduced.matches ? .15 : .5 })
        .to(cells, { opacity: 1, duration: reduced.matches ? .15 : .65, overwrite: true }, 0);
    };
    const click = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const card = target.closest<HTMLElement>("[data-select-project]");
      if (card) { event.preventDefault(); select(Number(card.dataset.selectProject)); }
      if (target.closest("[data-close-project]") || target === dialog) close();
    };
    const cancel = (event: Event) => { event.preventDefault(); close(); };
    const focus = (event: FocusEvent) => {
      const index = cells.indexOf(event.target as HTMLElement);
      if (index >= 0 && !dialog.open) focusRing?.(index);
    };
    const blur = (event: FocusEvent) => {
      if (!root.contains(event.relatedTarget as Node | null) && !dialog.open) restoreRing?.();
    };
    root.addEventListener("click", click);
    root.addEventListener("focusin", focus);
    root.addEventListener("focusout", blur);
    dialog.addEventListener("cancel", cancel);
    return () => {
      reveal?.kill();
      gsap.killTweensOf([dialog, ...cells]);
      if (dialog.open) { dialog.close(); document.body.style.overflow = previousOverflow; }
      root.removeEventListener("click", click);
      root.removeEventListener("focusin", focus);
      root.removeEventListener("focusout", blur);
      dialog.removeEventListener("cancel", cancel);
      media.revert();
    };
  }, [projects]);

  return (
    <div className="project-orbit" ref={scene} role="region" aria-label="Project image gallery">
      <div className="project-orbit-ring">
        {projects.map((project, index) => (
          <a className="project-orbit-cell" key={project.number}
            data-select-project={index} aria-haspopup="dialog" href={`#project-${project.number}`} aria-label={`View ${project.name} project details`}>
            <div className="project-orbit-card">
              <div className="project-orbit-face">
                <Image src={project.image} alt={`${project.name} application screenshot`} fill
                  sizes="(max-width: 900px) 80vw, 50vw" unoptimized />
              </div>
              <div className="project-orbit-face project-orbit-back" aria-hidden="true">
                <Image src={project.image} alt="" fill sizes="50vw" unoptimized />
              </div>
            </div>
            <span className="project-orbit-caption"><span>{project.number}</span>{project.name}</span>
          </a>
        ))}
      </div>
      <dialog className="project-viewer" aria-label="Project details">
        <div className="project-viewer-shell">
          <div className="project-viewer-toolbar">
            <nav aria-label="Choose a project">
              {projects.map((project, index) => (
                <button type="button" key={project.number} data-select-project={index} aria-pressed="false">
                  <span>{project.number}</span> {project.name}
                </button>
              ))}
            </nav>
            <button type="button" data-close-project aria-label="Close project details">Close ×</button>
          </div>
          <div className="project-viewer-content">{children}</div>
        </div>
      </dialog>
    </div>
  );
}
