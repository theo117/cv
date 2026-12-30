"use client";
import { useEffect } from "react";
export default function PortfolioMotion() {
    useEffect(() => {
        const menu = document.querySelector<HTMLDetailsElement>(".mobile-nav");
        if (!menu) return;
        const click = (event: MouseEvent) => {
            const target = event.target;
            if (target instanceof Element && (!menu.contains(target) || target.closest("a"))) menu.open = false;
        };
        const key = (event: KeyboardEvent) => {
            if (event.key === "Escape" && menu.open) {
                menu.open = false;
                menu.querySelector("summary")?.focus();
            }
        };
        document.addEventListener("click", click);
        document.addEventListener("keydown", key);
        return () => {
            document.removeEventListener("click", click);
            document.removeEventListener("keydown", key);
        };
    }, []);
    useEffect(() => {
        const elements = document.querySelectorAll<HTMLElement>("[data-reveal]");
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
        // Animate only on first entry. A jump link, focus change or restored page
        // must never leave a section invisible while waiting for the observer.
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                observer.unobserve(entry.target);
                if (!entry.target.matches(":focus-within") && entry.boundingClientRect.top > 0) {
                    entry.target.classList.add("is-visible");
                }
            }
        });
        const observe = () => {
            observer.disconnect();
            elements.forEach(element => {
                if (reduced.matches) element.classList.remove("is-visible");
                else if (element.getBoundingClientRect().top >= window.innerHeight) observer.observe(element);
            });
        };
        observe();
        reduced.addEventListener("change", observe);
        return () => {
            observer.disconnect();
            reduced.removeEventListener("change", observe);
            elements.forEach(element => element.classList.remove("is-visible"));
        };
    }, []);
    // Switch the header surface as the opening scrolls out of view.
    useEffect(() => {
        const header = document.querySelector<HTMLElement>(".topbar");
        const opening = document.querySelector(".hero-sequence");
        if (!header || !opening) return;
        const surface = new IntersectionObserver(([entry]) => {
            header.dataset.surface = entry.isIntersecting ? "scene" : "solid";
        }, { rootMargin: "-98% 0px 0px 0px" });
        surface.observe(opening);

        const links = Array.from(header.querySelectorAll<HTMLAnchorElement>("nav a"));
        const reading = new IntersectionObserver(entries => {
            entries.forEach(({ target, isIntersecting }) => {
                links.filter(link => link.hash === `#${target.id}`).forEach(link => {
                    if (isIntersecting) link.setAttribute("aria-current", "true");
                    else link.removeAttribute("aria-current");
                });
            });
        }, { rootMargin: "-45% 0px -54% 0px" });
        document.querySelectorAll("main section[id]").forEach(section => reading.observe(section));
        return () => {
            surface.disconnect();
            reading.disconnect();
            delete header.dataset.surface;
        };
    }, []);
    return null;
}
