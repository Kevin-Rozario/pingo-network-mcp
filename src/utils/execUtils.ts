import { execFile } from "child_process";

export interface ExecResult {
  stdout: string;
  stderr: string;
}

/**
 * Runs a binary with argv-style arguments (no shell interpolation, so no
 * risk of shell metacharacter injection regardless of how args were built).
 * Always bounded by a timeout so a hung OS command can never hang the server.
 */
export function safeExecFile(
  command: string,
  args: string[],
  timeoutMs = 5000,
): Promise<ExecResult> {
  return new Promise((resolve, reject) => {
    execFile(
      command,
      args,
      { timeout: timeoutMs, windowsHide: true, maxBuffer: 1024 * 1024 },
      (error, stdout, stderr) => {
        // Many network CLIs (ping, traceroute) exit non-zero on partial loss
        // but still produce useful stdout - so we only hard-fail if there's
        // truly nothing to work with.
        if (error && !stdout) {
          reject(new Error(stderr?.toString() || error.message));
          return;
        }
        resolve({ stdout: stdout?.toString() ?? "", stderr: stderr?.toString() ?? "" });
      },
    );
  });
}

/** Simple concurrency-limited map, used by sweep/scan services to avoid fork-bombing. */
export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function runNext(): Promise<void> {
    const current = cursor++;
    if (current >= items.length) return;
    results[current] = await worker(items[current]);
    await runNext();
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => runNext());
  await Promise.all(workers);
  return results;
}
