import { safeExecFile } from "../utils/execUtils.js";
import { isValidPort } from "../utils/validators.js";

export interface IConnectionService {
  getActiveConnections(filterPort?: number): Promise<string>;
}

export class ConnectionService implements IConnectionService {
  public async getActiveConnections(filterPort?: number): Promise<string> {
    if (filterPort !== undefined && !isValidPort(filterPort)) {
      throw new Error("Invalid port filter provided.");
    }

    const isWindows = process.platform === "win32";
    const args = isWindows ? ["-ano"] : ["-anv"];
    const { stdout } = await safeExecFile("netstat", args, 5000);

    if (filterPort === undefined) return stdout;

    const filtered = stdout
      .split("\n")
      .filter((line, idx) => idx < 2 || line.includes(`:${filterPort}`))
      .join("\n");

    return filtered || `No active connections found on port ${filterPort}.`;
  }
}
