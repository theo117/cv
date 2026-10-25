"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

type OrbitProject = {
  number: string;
  name: string;
  image: string;
};

/** Scroll-driven perspective gallery inspired by the supplied Imersion reference. */
export default function ProjectOrbit({ projects }: { projects: readonly OrbitProject[] }) {
  const scene = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
      const root = scene.current;
      const ring = root?.querySelector<HTMLElement>(".project-orbit-ring");
      if (!root || !ring) return;
      const cells = Array.from(ring.querySelectorAll<HTMLElement>(".project-orbit-cell"));
      const position = () => {
        const radius = Math.max(240, ring.offsetWidth / 2 / Math.tan(Math.PI / Math.max(cells.length, 4)) * 1.85);
        cells.forEach((cell, index) => {
          cell.style.transform = `rotateY(${index * 360 / cells.length}deg) translateZ(${radius}px)`;
        });
        gsap.set(ring, { xPercent: -50, yPercent: -50, z: -radius });
      };
      position();
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: root,
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
          invalidateOnRefresh: true,
          onRefreshInit: position,
        },
      });
      timeline.fromTo(ring, { rotationY: 40, rotationX: 4, rotationZ: 3 },
        { rotationY: -260, rotationX: -4, rotationZ: -3, ease: "none" });
      // Keep keyboard navigation usable even when a card is behind the ring.
      const showFocused = (event: FocusEvent) => {
        const index = cells.indexOf(event.target as HTMLElement);
        if (index < 0) return;
        timeline.scrollTrigger?.disable(false);
        gsap.to(ring, { rotationY: -index * 360 / cells.length, duration: .35 });
      };
      const resume = (event: FocusEvent) => {
        if (!root.contains(event.relatedTarget as Node | null)) timeline.scrollTrigger?.enable();
      };
      root.addEventListener("focusin", showFocused);
      root.addEventListener("focusout", resume);
      return () => {
        gsap.killTweensOf(ring);
        cells.forEach(cell => cell.style.removeProperty("transform"));
        root.removeEventListener("focusin", showFocused);
        root.removeEventListener("focusout", resume);
      };
    });
    return () => media.revert();
  }, [projects]);

  return (
    <div className="project-orbit" ref={scene} role="region" aria-label="Project image gallery">
      <div className="project-orbit-ring">
        {projects.map(project => (
          <a className="project-orbit-cell" key={project.number}
            href={`#project-${project.number}`} aria-label={`View ${project.name} project details`}>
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
    </div>
  );
}
