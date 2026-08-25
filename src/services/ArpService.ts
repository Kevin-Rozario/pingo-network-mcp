import { safeExecFile } from "../utils/execUtils.js";
import { ArpEntry } from "../types/index.js";

export interface IArpService {
  getArpTable(): Promise<ArpEntry[]>;
}

const IP_RE = /(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/;
const MAC_RE = /([0-9A-Fa-f]{1,2}[:-]){5}[0-9A-Fa-f]{1,2}/;

export class ArpService implements IArpService {
  public async getArpTable(): Promise<ArpEntry[]> {
    const isWindows = process.platform === "win32";
    const args = isWindows ? ["-a"] : ["-a", "-n"];
    const { stdout } = await safeExecFile("arp", args, 5000);

    const entries: ArpEntry[] = [];
    for (const line of stdout.split("\n")) {
      const ipMatch = line.match(IP_RE);
      const macMatch = line.match(MAC_RE);
      if (ipMatch && macMatch) {
        entries.push({ ip: ipMatch[1], mac: macMatch[0], raw: line.trim() });
      }
    }
    return entries;
  }
}
