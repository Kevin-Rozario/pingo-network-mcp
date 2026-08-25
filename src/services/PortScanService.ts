import net from "net";
import { mapWithConcurrency } from "../utils/execUtils.js";
import { isValidPort, isValidPortRange, isValidTarget } from "../utils/validators.js";
import { PortCheckResult, PortScanResult } from "../types/index.js";

export interface IPortScanService {
  checkPort(host: string, port: number, timeoutMs?: number): Promise<PortCheckResult>;
  scanPortRange(
    host: string,
    startPort: number,
    endPort: number,
    concurrency?: number,
  ): Promise<PortScanResult>;
}

export class PortScanService implements IPortScanService {
  public checkPort(host: string, port: number, timeoutMs = 1000): Promise<PortCheckResult> {
    if (!isValidTarget(host)) throw new Error("Invalid host provided.");
    if (!isValidPort(port)) throw new Error("Invalid port - must be between 1 and 65535.");

    return new Promise((resolve) => {
      const start = Date.now();
      const socket = new net.Socket();

      const finish = (open: boolean) => {
        socket.destroy();
        resolve({ host, port, open, latencyMs: open ? Date.now() - start : undefined });
      };

      socket.setTimeout(timeoutMs);
      socket.once("connect", () => finish(true));
      socket.once("timeout", () => finish(false));
      socket.once("error", () => finish(false));

      socket.connect(port, host);
    });
  }

  public async scanPortRange(
    host: string,
    startPort: number,
    endPort: number,
    concurrency = 50,
  ): Promise<PortScanResult> {
    if (!isValidTarget(host)) throw new Error("Invalid host provided.");
    if (!isValidPortRange(startPort, endPort)) {
      throw new Error("Invalid port range - max span of 1024 ports per scan.");
    }

    const ports = Array.from({ length: endPort - startPort + 1 }, (_, i) => startPort + i);
    const start = Date.now();

    const results = await mapWithConcurrency(ports, concurrency, (port) =>
      this.checkPort(host, port, 800),
    );

    return {
      host,
      openPorts: results.filter((r) => r.open).map((r) => r.port),
      scannedRange: { start: startPort, end: endPort },
      durationMs: Date.now() - start,
    };
  }
}
