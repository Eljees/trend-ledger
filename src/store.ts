import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Snapshot } from "./types.ts";

const SNAPSHOT_FILE = /^(\d{4}-\d{2}-\d{2})\.json$/;

export class Store {
  readonly dir: string;

  constructor(dir: string) {
    this.dir = dir;
  }

  /**
   * History records the id of the repo it belongs to. In a copy made from the template the id differs,
   * so the copied history is cleared. Ids, unlike names, survive a rename.
   */
  async claim(repositoryId: string): Promise<boolean> {
    const file = join(this.dir, "owner.json");
    const owner = await readIfExists(file);
    if (owner !== undefined && (JSON.parse(owner) as { repositoryId?: string }).repositoryId === repositoryId) return false;
    await rm(this.dir, { recursive: true, force: true });
    await mkdir(this.dir, { recursive: true });
    await writeFile(file, `${JSON.stringify({ repositoryId })}\n`);
    return true;
  }

  async dates(topic: string): Promise<string[]> {
    try {
      const files = await readdir(join(this.dir, topic));
      return files.flatMap((file) => SNAPSHOT_FILE.exec(file)?.[1] ?? []).sort();
    } catch (error) {
      if (isMissing(error)) return [];
      throw error;
    }
  }

  async read(topic: string, date: string): Promise<Snapshot> {
    return JSON.parse(await readFile(this.path(topic, date), "utf8")) as Snapshot;
  }

  async write(snapshot: Snapshot): Promise<void> {
    await mkdir(join(this.dir, snapshot.topic), { recursive: true });
    await writeFile(this.path(snapshot.topic, snapshot.date), serialize(snapshot));
  }

  private path(topic: string, date: string): string {
    return join(this.dir, topic, `${date}.json`);
  }
}

/** Valid JSON with one repo per line: compact, but still readable in a diff. */
export function serialize({ date, topic, repos }: Snapshot): string {
  const lines = repos.map(({ id, name, stars }) => `    ${JSON.stringify({ id, name, stars })}`);
  return `{\n  "date": ${JSON.stringify(date)},\n  "topic": ${JSON.stringify(topic)},\n  "repos": [\n${lines.join(",\n")}\n  ]\n}\n`;
}

async function readIfExists(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, "utf8");
  } catch (error) {
    if (isMissing(error)) return undefined;
    throw error;
  }
}

function isMissing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === "ENOENT";
}
