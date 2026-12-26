import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Follows new text while the reader is at the end of the conversation, and
 * leaves the scroll position alone as soon as they scroll up.
 */
export function useStickToBottom(content: unknown) {
  const list = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const lastTop = useRef(0);
  const [away, setAway] = useState(false);

  const scrollToEnd = useCallback(() => {
    following.current = true;
    setAway(false);
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, []);

  const onScroll = useCallback(() => {
    const element = list.current;
    if (!element) return;
    const distance = element.scrollHeight - element.clientHeight - element.scrollTop;
    // Direction matters: a small upward scroll must win even close to the end.
    if (element.scrollTop < lastTop.current && distance > 4) following.current = false;
    else if (distance < 24) following.current = true;
    lastTop.current = element.scrollTop;
    setAway(!following.current);
  }, []);

  useLayoutEffect(() => {
    if (following.current) scrollToEnd();
  }, [content, scrollToEnd]);

  // The list shrinks when the on-screen keyboard opens or the input grows.
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (following.current) scrollToEnd();
    });
    if (list.current) observer.observe(list.current);
    return () => observer.disconnect();
  }, [scrollToEnd]);

  return { list, onScroll, away, scrollToEnd };
}
