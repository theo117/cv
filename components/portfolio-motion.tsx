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
        if (reduced.matches)
            return;
        // Starts once a tenth of the window is past the element's top edge, so the
        // movement is seen. Anything already scrolled past counts as seen.
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                }
            });
        }, { rootMargin: "100000px 0px -10% 0px" });
        elements.forEach(element => {
            // Never hide what the visitor is already looking at.
            if (element.getBoundingClientRect().top < window.innerHeight) return;
            element.classList.add("will-reveal");
            observer.observe(element);
        });
        const onChange = () => { if (reduced.matches)
            elements.forEach(element => element.classList.remove("will-reveal")); };
        reduced.addEventListener("change", onChange);
        return () => { observer.disconnect(); reduced.removeEventListener("change", onChange); elements.forEach(element => element.classList.remove("will-reveal")); };
    }, []);
    // The header stays in reach: clear while the scene fills the window, solid
    // from the moment its text starts to scroll away underneath.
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
