import { daysBefore } from "./dates.ts";
import type { Repo, Snapshot } from "./types.ts";

/** How many days older than the ideal date a baseline may be, to survive a missed run. */
const TOLERANCE_DAYS = 2;

export interface Growth {
  repo: Repo;
  gained: number;
}

/** The newest date at least `days` old, or undefined if history is too short or has a long gap. */
export function pickBaseline(dates: string[], today: string, days: number): string | undefined {
  const newest = daysBefore(today, days);
  const oldest = daysBefore(today, days + TOLERANCE_DAYS);
  return dates.filter((date) => date <= newest && date >= oldest).sort().at(-1);
}

/** Matches by id, so renamed repos keep their history. Repos missing from the baseline are left out. */
export function fastestGrowing(repos: Repo[], baseline: Snapshot, limit: number): Growth[] {
  const before = new Map(baseline.repos.map((repo) => [repo.id, repo.stars]));
  return repos
    .flatMap((repo) => {
      const stars = before.get(repo.id);
      return stars === undefined ? [] : [{ repo, gained: repo.stars - stars }];
    })
    .filter((growth) => growth.gained > 0)
    .sort((a, b) => b.gained - a.gained || b.repo.stars - a.repo.stars)
    .slice(0, limit);
}
