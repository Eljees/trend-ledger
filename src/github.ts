import { setTimeout as sleep } from "node:timers/promises";
import { daysBefore } from "./dates.ts";
import type { Repo } from "./types.ts";

const PER_QUERY = 100;
const NEW_REPO_DAYS = 90;
const ATTEMPTS = 3;

export interface FetchOptions {
  token?: string | undefined;
  fetch?: typeof fetch;
  retryDelayMs?: number;
}

/** The biggest repos in a topic, plus the biggest ones created recently. */
export async function fetchTopic(topic: string, date: string, options: FetchOptions = {}): Promise<Repo[]> {
  const queries = [`topic:${topic}`, `topic:${topic} created:>=${daysBefore(date, NEW_REPO_DAYS)}`];
  const byId = new Map<number, Repo>();
  for (const query of queries) {
    for (const repo of await search(query, options)) byId.set(repo.id, repo);
  }
  return [...byId.values()].sort((a, b) => b.stars - a.stars || a.id - b.id);
}

async function search(query: string, options: FetchOptions): Promise<Repo[]> {
  const request = options.fetch ?? fetch;
  const url = new URL("https://api.github.com/search/repositories");
  url.search = new URLSearchParams({ q: query, sort: "stars", order: "desc", per_page: String(PER_QUERY) }).toString();
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "trend-ledger",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  let problem = "";
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    if (attempt > 1) await sleep((options.retryDelayMs ?? 20_000) * (attempt - 1));
    let response: Response;
    try {
      response = await request(url, { headers, signal: AbortSignal.timeout(30_000) });
    } catch (error) {
      problem = String(error);
      continue;
    }
    if (response.ok) {
      const body = (await response.json()) as { incomplete_results?: boolean; items?: unknown };
      if (body.incomplete_results) {
        problem = "GitHub returned incomplete results";
        continue;
      }
      if (!Array.isArray(body.items)) throw new Error(`Search "${query}" returned an unexpected response.`);
      return body.items.map(toRepo);
    }
    problem = `HTTP ${response.status}`;
    const retryable = response.status >= 500 || response.status === 403 || response.status === 429;
    if (!retryable) break;
  }
  throw new Error(`Search "${query}" failed: ${problem}`);
}

function toRepo(item: any): Repo {
  if (!Number.isSafeInteger(item?.id) || !/^[\w.-]+\/[\w.-]+$/.test(item.full_name) || !Number.isSafeInteger(item.stargazers_count)) {
    throw new Error("GitHub returned a repository in an unexpected format.");
  }
  return {
    id: item.id,
    name: item.full_name,
    stars: item.stargazers_count,
    language: typeof item.language === "string" ? item.language : null,
    description: typeof item.description === "string" ? item.description : null,
  };
}
