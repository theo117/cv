export type ServerEvent = { event: string; data: string };

/**
 * Reads server-sent events from a response body. The browser's own `EventSource`
 * cannot send a POST. A network chunk can end anywhere, even inside a character
 * or between "\r" and "\n", so unfinished input is kept until the rest arrives.
 * An event that is still unfinished when the body ends is dropped.
 */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<ServerEvent, void, void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let event = "";
  let data: string[] = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return;
      buffer += decoder.decode(value, { stream: true });
      // A final "\r" is left in the buffer: the next chunk may start with its "\n".
      const lines = buffer.split(/\r\n|\n|\r(?!$)/);
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line) {
          if (data.length) yield { event: event || "message", data: data.join("\n") };
          event = "";
          data = [];
          continue;
        }
        const [, field, content] = /^([^:]*):? ?([^]*)$/.exec(line) ?? [];
        if (field === "event") event = content;
        else if (field === "data") data.push(content);
      }
    }
  } finally {
    // Also reached when the caller stops early: let go of the connection.
    reader.cancel().catch(() => {});
  }
}
