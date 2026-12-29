"use client";

import Image from "next/image";
import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useProjectRing } from "./use-project-ring";

type OrbitProject = {
  number: string;
  name: string;
  image: string;
};

/** Projects appear twice around the ring; the second set is for sight and pointer only. */
const COPIES = 2;

/**
 * A ring of project screenshots that turns with the page, by dragging or with the
 * buttons, and the viewer that opens from it. Visitors who prefer reduced motion
 * get a plain sideways list instead.
 */
export default function ProjectOrbit({ projects, children }: { projects: readonly OrbitProject[]; children: ReactNode }) {
  const scene = useRef<HTMLDivElement>(null);
  const { active, controls } = useProjectRing(scene, projects.length);

  useEffect(() => {
    const root = scene.current!;
    const dialog = root.querySelector<HTMLDialogElement>("dialog")!;
    const panels = Array.from(dialog.querySelectorAll<HTMLElement>("[data-project-panel]"));
    const selectors = Array.from(dialog.querySelectorAll<HTMLButtonElement>("[data-select-project]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let selected = -1;
    let requested = -1;
    let closing = false;
    let opener: HTMLElement | null = null;
    let previousOverflow = "";
    let reveal: gsap.core.Timeline | undefined;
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
      const details = panel.querySelectorAll(".project-facts > div, .tags li, .project-links a");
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
      controls.current.show(index);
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
      } }).to(dialog, { opacity: 0, duration: reduced.matches ? .15 : .5 });
    };
    const click = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const card = target.closest<HTMLElement>("[data-select-project]");
      if (card) { event.preventDefault(); select(Number(card.dataset.selectProject)); }
      if (target.closest("[data-close-project]") || target === dialog) close();
    };
    const cancel = (event: Event) => { event.preventDefault(); close(); };
    root.addEventListener("click", click);
    dialog.addEventListener("cancel", cancel);
    return () => {
      reveal?.kill();
      gsap.killTweensOf(dialog);
      if (dialog.open) { dialog.close(); document.body.style.overflow = previousOverflow; }
      root.removeEventListener("click", click);
      dialog.removeEventListener("cancel", cancel);
    };
  }, [projects, controls]);

  return (
    <div className="project-orbit" ref={scene} role="region" aria-label="Project image gallery">
      <div className="project-orbit-track" style={{ "--projects": projects.length } as CSSProperties}>
        <div className="project-orbit-pin">
          <div className="project-orbit-stage">
            <div className="project-orbit-ring">
              {Array.from({ length: COPIES }, (_, copy) => projects.map((project, index) => {
                const faces = (
                  <>
                    <div className="project-orbit-card">
                      <div className="project-orbit-face">
                        <Image src={project.image} alt={copy ? "" : `${project.name} application screenshot`} fill
                          sizes="(max-width: 900px) 80vw, 50vw" unoptimized />
                      </div>
                      <div className="project-orbit-face project-orbit-back" aria-hidden="true">
                        <Image src={project.image} alt="" fill sizes="50vw" unoptimized />
                      </div>
                    </div>
                    <span className="project-orbit-caption"><span>{project.number}</span>{project.name}</span>
                  </>
                );
                return copy ? (
                  <div className="project-orbit-cell project-orbit-copy" key={`${copy}-${project.number}`} data-select-project={index} aria-hidden="true">{faces}</div>
                ) : (
                  <a className="project-orbit-cell" key={project.number} data-select-project={index} aria-haspopup="dialog"
                    href={`#project-${project.number}`} aria-label={`View ${project.name} project details`}>{faces}</a>
                );
              }))}
            </div>
          </div>
          <div className="project-orbit-controls shell">
            <button type="button" onClick={() => controls.current.turn(-1)} aria-label="Previous project"><ArrowLeft size={20} aria-hidden="true" /></button>
            <button type="button" className="project-orbit-current" data-select-project={active} aria-haspopup="dialog">
              <span>{projects[active].number} / {String(projects.length).padStart(2, "0")}</span>
              <strong key={active}>{projects[active].name}</strong>
              <span className="project-orbit-open">View details</span>
            </button>
            <button type="button" onClick={() => controls.current.turn(1)} aria-label="Next project"><ArrowRight size={20} aria-hidden="true" /></button>
          </div>
        </div>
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
