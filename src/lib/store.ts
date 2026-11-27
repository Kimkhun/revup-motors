import fs from "node:fs/promises";
import path from "node:path";

/**
 * Tiny JSON-file "database" for the class project. Files live in /data (git-ignored).
 * Writes are serialised through one queue shared by every module instance
 * (route handlers, server components and the bot all touch the same files).
 */
const g = globalThis as unknown as { __storeQueue?: Promise<unknown> };

export function jsonStore<T>(file: string, seed: () => T) {
  const FILE = path.join(process.cwd(), "data", file);

  async function read(): Promise<T> {
    try {
      return JSON.parse(await fs.readFile(FILE, "utf8")) as T;
    } catch {
      return seed();
    }
  }

  function mutate<R>(fn: (data: T) => R): Promise<R> {
    const run = (g.__storeQueue ?? Promise.resolve()).then(async () => {
      const data = await read();
      const result = fn(data);
      await fs.mkdir(path.dirname(FILE), { recursive: true });
      await fs.writeFile(FILE, JSON.stringify(data, null, 2));
      return result;
    });
    g.__storeQueue = run.catch(() => {});
    return run;
  }

  return { read, mutate };
}
