import type { Config } from "./types.ts";

const TOPIC = /^[a-z0-9][a-z0-9-]{0,49}$/;
const MAX_TOPICS = 5;

/** Topics become search terms and folder names, so they are validated strictly. */
export function parseConfig(text: string): Config {
  const raw = JSON.parse(text) as Partial<Config> | null;
  const topics = raw?.topics;
  if (!Array.isArray(topics) || topics.length === 0 || topics.length > MAX_TOPICS) {
    throw new Error(`Config: "topics" must list 1 to ${MAX_TOPICS} GitHub topics.`);
  }
  for (const topic of topics) {
    if (typeof topic !== "string" || !TOPIC.test(topic)) {
      throw new Error(`Config: ${JSON.stringify(topic)} is not a valid GitHub topic (use lowercase letters, numbers and hyphens).`);
    }
  }
  if (new Set(topics).size !== topics.length) {
    throw new Error("Config: each topic may only be listed once.");
  }
  const author = raw?.commitAuthor ?? null;
  if (author !== null && !(isLine(author.name) && isLine(author.email) && author.email.includes("@"))) {
    throw new Error('Config: "commitAuthor" must be null or have a "name" and an "email".');
  }
  return { topics, commitAuthor: author };
}

function isLine(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "" && !/[\r\n]/.test(value);
}
