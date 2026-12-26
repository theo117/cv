// NEXT_PUBLIC_ values are copied into the browser bundle at build time.
// They are public by definition: never put a key, token or password in one.

/** On under `next dev`, off in production builds, unless set to "true" or "false". */
export function isAssistantEnabled(flag: string | undefined, nodeEnv: string | undefined) {
  if (flag === "true") return true;
  if (flag === "false") return false;
  return nodeEnv === "development";
}

/** Live only when asked for by name, so an unset or misspelt value gives the labelled demo. */
export function isLiveMode(mode = process.env.NEXT_PUBLIC_AI_MODE) {
  return mode === "live";
}

/** Full chat endpoint for a base URL such as https://ai.teodordev.co.za, or null. */
export function chatEndpoint(baseUrl = process.env.NEXT_PUBLIC_AI_API_BASE_URL) {
  return baseUrl ? `${baseUrl.replace(/\/+$/, "")}/api/v1/cv/chat` : null;
}

export const MAX_MESSAGE_LENGTH = 500;
