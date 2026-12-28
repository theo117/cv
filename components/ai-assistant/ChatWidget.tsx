"use client";

import { Component, type ComponentType, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { OPEN_ASSISTANT } from "@/lib/ai/open-assistant";
import ChatLauncher, { type LauncherStatus } from "./ChatLauncher";
import type { ChatPanelProps, Prompt } from "./ChatPanel";

/** If the assistant ever throws while rendering, drop it and leave the page intact. */
class AssistantBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Entry point, mounted once in app/layout.tsx. Only the launcher is in the
 * initial page. The panel, with the conversation and AI client, is a separate
 * download on first use. After that it stays mounted and is only hidden, which
 * is what preserves the conversation between openings.
 */
export default function ChatWidget() {
  const [Panel, setPanel] = useState<ComponentType<ChatPanelProps> | null>(null);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<LauncherStatus>("idle");
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const isOpen = useRef(false);
  const loading = useRef<Promise<void> | null>(null);

  const load = useCallback(() => {
    loading.current ??= import("./ChatPanel").then(module => setPanel(() => module.default));
    return loading.current;
  }, []);

  // A head start while the pointer or focus rests on the launcher. A failure
  // here is ignored; the click reports it.
  const preload = useCallback(() => { load().catch(() => {}); }, [load]);

  async function show(from: HTMLElement | null = launcher.current) {
    if (status === "error") return reload();
    if (!isOpen.current) opener.current = from;
    setStatus("loading");
    try {
      await load();
      isOpen.current = true;
      setOpen(true);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  // The bundler remembers a failed download, so only a fresh page can retry it.
  // Check that the site is reachable first, or an offline visitor would lose the page.
  async function reload() {
    try {
      const response = await fetch(window.location.pathname, { method: "HEAD", cache: "no-store" });
      if (response.ok) window.location.reload();
    } catch {
      // Still offline: keep the message and the page.
    }
  }

  // Buttons elsewhere in the page open the assistant through this event.
  const showLatest = useRef(show);
  useEffect(() => { showLatest.current = show; });
  useEffect(() => {
    const onRequest = (event: Event) => {
      const text = (event as CustomEvent<string | undefined>).detail;
      if (text) setPrompt(previous => ({ id: (previous?.id ?? 0) + 1, text }));
      void showLatest.current(document.activeElement as HTMLElement | null);
    };
    window.addEventListener(OPEN_ASSISTANT, onRequest);
    return () => window.removeEventListener(OPEN_ASSISTANT, onRequest);
  }, []);

  const hide = useCallback(() => {
    isOpen.current = false;
    setOpen(false);
  }, []);

  const notifyReply = useCallback(() => {
    if (!isOpen.current) setStatus("ready");
  }, []);

  return (
    <AssistantBoundary>
      <ChatLauncher ref={launcher} open={open} status={status} onOpen={() => show()} onPreload={preload} />
      {Panel && <Panel open={open} onHide={hide} onReply={notifyReply} opener={opener} prompt={prompt} />}
    </AssistantBoundary>
  );
}
