import type { Growth } from "./growth.ts";

const START = "<!-- trends:start -->";
const END = "<!-- trends:end -->";
const MAX_DESCRIPTION = 90;

export interface Window {
  days: number;
  baseline: string | undefined;
  growth: Growth[];
}

export interface TopicReport {
  topic: string;
  windows: Window[];
}

export function renderReport(date: string, topics: TopicReport[]): string {
  const sections = topics.map(({ topic, windows }) => `### ${topic}\n\n${windows.map(renderWindow).join("\n\n")}`);
  return [`_Last updated: ${date} (UTC)_`, ...sections].join("\n\n");
}

function renderWindow({ days, baseline, growth }: Window): string {
  const label = days === 1 ? "1 day" : `${days} days`;
  if (!baseline) return `**${label}:** not enough history yet.`;
  const heading = `**${label}** (since ${baseline})`;
  if (growth.length === 0) return `${heading}: no tracked repo gained stars.`;
  const rows = growth.map(({ repo, gained }, index) =>
    `| ${index + 1} | [${repo.name}](https://github.com/${repo.name}) | +${format(gained)} | ${format(repo.stars)} | ${clean(repo.language ?? "")} | ${clean(repo.description ?? "")} |`,
  );
  return [heading, "", "| # | Repo | Gained | Stars | Language | About |", "|--:|---|--:|--:|---|---|", ...rows].join("\n");
}

function format(value: number): string {
  return value.toLocaleString("en-US");
}

/** Descriptions are written by strangers: keep them as one line of plain text. */
export function clean(text: string): string {
  const line = text.replace(/\s+/g, " ").trim();
  const characters = [...line];
  const short = characters.length > MAX_DESCRIPTION ? `${characters.slice(0, MAX_DESCRIPTION - 1).join("").trimEnd()}…` : line;
  return short.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/[\\`*_[\]|~]/g, "\\$&");
}

export function replaceReport(readme: string, report: string): string {
  const start = readme.indexOf(START);
  const end = readme.indexOf(END);
  if (start === -1 || end < start) throw new Error(`README.md must contain ${START} followed by ${END}.`);
  return `${readme.slice(0, start + START.length)}\n${report}\n${readme.slice(end)}`;
}
