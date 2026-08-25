import { safeExecFile, mapWithConcurrency } from "../utils/execUtils.js";
import { isValidIPv4, isValidSweepCidr } from "../utils/validators.js";
import { PingResult, PingSweepResult } from "../types/index.js";

export interface IPingService {
  pingDevice(ip: string): Promise<PingResult>;
  pingSweep(cidr: string, concurrency?: number): Promise<PingSweepResult>;
}

const LATENCY_REGEX = /time[=<]([\d.]+)\s*ms/i;

export class PingService implements IPingService {
  public async pingDevice(ip: string): Promise<PingResult> {
    if (!isValidIPv4(ip)) {
      throw new Error("Invalid IP address formatting provided.");
    }

    const isWindows = process.platform === "win32";
    const args = isWindows ? ["-n", "2", "-w", "1500", ip] : ["-c", "2", "-W", "2", ip];

    try {
      const { stdout } = await safeExecFile("ping", args, 4000);
      const match = stdout.match(LATENCY_REGEX);
      return {
        host: ip,
        alive: true,
        latencyMs: match ? Number(match[1]) : undefined,
        raw: stdout,
      };
    } catch (error: any) {
      return { host: ip, alive: false, error: error.message };
    }
  }

  public async pingSweep(cidr: string, concurrency = 20): Promise<PingSweepResult> {
    const { valid, base, prefix } = isValidSweepCidr(cidr);
    if (!valid || !base || !prefix) {
      throw new Error("Invalid CIDR - use a.b.c.d/prefix with prefix between 24 and 32.");
    }

    const hosts = this.enumerateHosts(base, prefix);
    const start = Date.now();

    const results = await mapWithConcurrency(hosts, concurrency, (host) => this.pingDevice(host));

    return {
      cidr,
      aliveHosts: results.filter((r) => r.alive),
      scannedCount: hosts.length,
      durationMs: Date.now() - start,
    };
  }

  /** Enumerates usable host addresses for a /24-/32 network (bounded by validator). */
  private enumerateHosts(base: string, prefix: number): string[] {
    const octets = base.split(".").map(Number);
    const baseInt = (octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3];
    const hostBits = 32 - prefix;
    const networkInt = baseInt & (~0 << hostBits);
    const hostCount = Math.pow(2, hostBits);

    const hosts: string[] = [];
    // Skip network (.0) and broadcast (.255) addresses for prefixes < 32.
    const startOffset = hostBits > 0 ? 1 : 0;
    const endOffset = hostBits > 0 ? hostCount - 1 : hostCount;

    for (let i = startOffset; i < endOffset; i++) {
      const ipInt = networkInt + i;
      hosts.push(
        [(ipInt >>> 24) & 255, (ipInt >>> 16) & 255, (ipInt >>> 8) & 255, ipInt & 255].join("."),
      );
    }
    return hosts;
  }
}
