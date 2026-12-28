import { fileURLToPath } from "node:url";
import { toDate } from "./dates.ts";
import { fetchTopic } from "./github.ts";
import { run } from "./run.ts";

try {
  await run({
    root: fileURLToPath(new URL("..", import.meta.url)),
    date: toDate(new Date()),
    repositoryId: process.env.GITHUB_REPOSITORY_ID,
    fetchTopic: (topic, date) => fetchTopic(topic, date, { token: process.env.GITHUB_TOKEN }),
    log: console.log,
  });
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
