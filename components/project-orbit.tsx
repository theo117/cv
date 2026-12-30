"use client";

import Image from "next/image";
import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useProjectDeck } from "./use-project-deck";

type OrbitProject = {
  number: string;
  name: string;
  image: string;
};

/** One link per project. The same links form a scrollable list without motion. */
export default function ProjectOrbit({ projects, children }: { projects: readonly OrbitProject[]; children: ReactNode }) {
  const scene = useRef<HTMLDivElement>(null);
  const { active, controls } = useProjectDeck(scene, projects.length);

  useEffect(() => {
    const root = scene.current!;
    const dialog = root.querySelector<HTMLDialogElement>("dialog")!;
    const panels = Array.from(dialog.querySelectorAll<HTMLElement>("[data-project-panel]"));
    const selectors = Array.from(dialog.querySelectorAll<HTMLButtonElement>("[data-select-project]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let selected = -1;
    let closing = false;
    let opener: HTMLElement | null = null;
    let previousOverflow = "";
    let exit: Animation | undefined;
    const pauseVideos = () => dialog.querySelectorAll("video").forEach(video => video.pause());
    const select = (index: number) => {
      if (closing || selected === index) return;
      controls.current.show(index);
      pauseVideos();
      dialog.dataset.direction = index < selected ? "back" : "forward";
      selected = index;
      panels.forEach((panel, i) => { panel.hidden = i !== index; });
      selectors.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
      const titleId = `viewer-${projects[index].number}-title`;
      panels[index].querySelector("h3")!.id = titleId;
      dialog.setAttribute("aria-labelledby", titleId);
      dialog.querySelector<HTMLElement>(".project-viewer-content")!.scrollTop = 0;
      if (!dialog.open) {
        opener = document.activeElement as HTMLElement;
        previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        dialog.classList.remove("is-closing");
        dialog.showModal();
      }
    };
    const finishClose = () => {
      dialog.close();
      panels.forEach(panel => { panel.hidden = true; });
      document.body.style.overflow = previousOverflow;
      selected = -1;
      closing = false;
      opener?.focus({ preventScroll: true });
    };
    const close = () => {
      if (closing || !dialog.open) return;
      closing = true;
      pauseVideos();
      if (reduced.matches) return finishClose();
      dialog.classList.add("is-closing");
      exit = dialog.animate([
        { clipPath: "inset(0% 0%)", transform: "scale(1)" },
        { clipPath: "inset(49.9% 9%)", transform: "scale(.96)" },
      ], { duration: 240, easing: "cubic-bezier(.55, 0, .85, .45)" });
      exit.onfinish = finishClose;
    };
    const motionChanged = () => { if (reduced.matches && closing) exit?.finish(); };
    reduced.addEventListener("change", motionChanged);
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
      exit?.cancel();
      reduced.removeEventListener("change", motionChanged);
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
            <div className="project-orbit-deck">
              {projects.map((project, index) => (
                <a className="project-orbit-cell" key={project.number} data-select-project={index} aria-haspopup="dialog"
                  href={`#project-${project.number}`} aria-label={`View ${project.name} project details`}>
                  <div className="project-orbit-card">
                    <div className="project-orbit-face">
                      <Image src={project.image} alt={`${project.name} application screenshot`} fill
                        sizes="(max-width: 900px) 80vw, 50vw" unoptimized />
                    </div>
                  </div>
                  <span className="project-orbit-caption"><span>{project.number}</span>{project.name}</span>
                </a>
              ))}
            </div>
          </div>
          <div className="project-orbit-controls shell">
            <button type="button" onClick={() => controls.current.turn(-1)} aria-label="Previous project"><ArrowLeft size={20} aria-hidden="true" /></button>
            <button type="button" className="project-orbit-current" data-select-project={active} aria-haspopup="dialog">
              <span>{projects[active].number} / {String(projects.length).padStart(2, "0")}</span>
              <strong key={active} aria-live="polite">{projects[active].name}</strong>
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
