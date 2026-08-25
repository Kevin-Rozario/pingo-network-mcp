import { safeExecFile } from "../utils/execUtils.js";
import { isValidTarget } from "../utils/validators.js";
import { TracerouteResult } from "../types/index.js";

export interface ITracerouteService {
  traceroute(target: string): Promise<TracerouteResult>;
}

export class TracerouteService implements ITracerouteService {
  public async traceroute(target: string): Promise<TracerouteResult> {
    if (!isValidTarget(target)) {
      throw new Error("Invalid target - must be a valid IPv4 address or hostname.");
    }

    const isWindows = process.platform === "win32";
    const command = isWindows ? "tracert" : "traceroute";
    const args = isWindows ? ["-h", "15", "-w", "1000", target] : ["-m", "15", "-w", "2", target];

    const { stdout } = await safeExecFile(command, args, 15000);
    const hopCount = stdout.split("\n").filter((line) => /^\s*\d+/.test(line)).length;

    return { target, raw: stdout, hopCount };
  }
}
