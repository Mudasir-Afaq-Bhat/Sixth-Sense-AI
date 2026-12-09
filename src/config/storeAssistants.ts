/**
 * Voice-assistant agent IDs per demo store, supplied through environment
 * variables so no provider identifiers are committed to source control.
 * See `.env.example`.
 */
const AGENTS: Record<string, string | undefined> = {
  starbucks: import.meta.env.VITE_ELEVENLABS_AGENT_STARBUCKS,
  zara: import.meta.env.VITE_ELEVENLABS_AGENT_ZARA,
}

const DEFAULT_AGENT: string | undefined = import.meta.env.VITE_ELEVENLABS_AGENT_DEFAULT

/** Resolve the assistant agent for a store, falling back to the default agent. */
export const getStoreAgentId = (storeName: string): string =>
  AGENTS[storeName.toLowerCase()] ?? DEFAULT_AGENT ?? ""
