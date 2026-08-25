import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { IInterfaceService } from "../services/InterfaceService.js";
import { IPingService } from "../services/PingService.js";
import { ITracerouteService } from "../services/TracerouteService.js";
import { IDnsService } from "../services/DnsService.js";
import { IPortScanService } from "../services/PortScanService.js";
import { IArpService } from "../services/ArpService.js";
import { IConnectionService } from "../services/ConnectionService.js";
import { IHttpCheckService } from "../services/HttpCheckService.js";

export interface PingoServices {
  interfaceService: IInterfaceService;
  pingService: IPingService;
  tracerouteService: ITracerouteService;
  dnsService: IDnsService;
  portScanService: IPortScanService;
  arpService: IArpService;
  connectionService: IConnectionService;
  httpCheckService: IHttpCheckService;
}

/** Wraps a handler so every tool returns the MCP content shape and never throws raw. */
function wrap<T>(fn: () => Promise<T> | T) {
  return async () => {
    try {
      const data = await fn();
      const text = typeof data === "string" ? data : JSON.stringify(data, null, 2);
      return { content: [{ type: "text" as const, text }] };
    } catch (error: any) {
      return { isError: true, content: [{ type: "text" as const, text: error.message }] };
    }
  };
}

export class PingoMcpController {
  private readonly services: PingoServices;

  constructor(services: PingoServices) {
    this.services = services;
  }

  public buildServerInstance(): McpServer {
    const server = new McpServer({ name: "pingo-network-monitor", version: "1.0.0" });
    this.registerTools(server);
    return server;
  }

  private registerTools(server: McpServer): void {
    const s = this.services;

    server.registerTool(
      "get_network_interfaces",
      {
        description: "Lists local IPv4 network interfaces (name, address, netmask, MAC).",
        inputSchema: z.object({}),
      },
      wrap(() => s.interfaceService.getLocalInterfaces()),
    );

    server.registerTool(
      "ping_device",
      {
        description: "Pings a single IPv4 address and reports whether it's alive and its latency.",
        inputSchema: z.object({ ip: z.string() }),
      },
      async ({ ip }: { ip: string }) => await wrap(() => s.pingService.pingDevice(ip))(),
    );

    server.registerTool(
      "ping_sweep",
      {
        description:
          "Sweeps a CIDR range (prefix /24-/32 only) with concurrent pings to discover live hosts.",
        inputSchema: z.object({ cidr: z.string(), concurrency: z.number().optional() }),
      },
      async ({ cidr, concurrency }: { cidr: string; concurrency?: number }) =>
        await wrap(() => s.pingService.pingSweep(cidr, concurrency))(),
    );

    server.registerTool(
      "traceroute",
      {
        description: "Runs an OS-native traceroute/tracert to a target host or IP.",
        inputSchema: z.object({ target: z.string() }),
      },
      async ({ target }: { target: string }) =>
        await wrap(() => s.tracerouteService.traceroute(target))(),
    );

    server.registerTool(
      "dns_lookup",
      {
        description: "Resolves a hostname to its IPv4/IPv6 addresses.",
        inputSchema: z.object({ hostname: z.string() }),
      },
      async ({ hostname }: { hostname: string }) =>
        await wrap(() => s.dnsService.resolveHost(hostname))(),
    );

    server.registerTool(
      "reverse_dns_lookup",
      {
        description: "Resolves an IPv4 address back to its hostname(s), if any.",
        inputSchema: z.object({ ip: z.string() }),
      },
      async ({ ip }: { ip: string }) => await wrap(() => s.dnsService.reverseLookup(ip))(),
    );

    server.registerTool(
      "check_port",
      {
        description: "Checks whether a single TCP port is open on a host.",
        inputSchema: z.object({
          host: z.string(),
          port: z.number(),
          timeoutMs: z.number().optional(),
        }),
      },
      async ({ host, port, timeoutMs }: { host: string; port: number; timeoutMs?: number }) =>
        await wrap(() => s.portScanService.checkPort(host, port, timeoutMs))(),
    );

    server.registerTool(
      "scan_port_range",
      {
        description:
          "Scans a range of TCP ports on a host (max span 1024 ports) and lists open ones.",
        inputSchema: z.object({
          host: z.string(),
          startPort: z.number(),
          endPort: z.number(),
          concurrency: z.number().optional(),
        }),
      },
      async ({
        host,
        startPort,
        endPort,
        concurrency,
      }: {
        host: string;
        startPort: number;
        endPort: number;
        concurrency?: number;
      }) =>
        await wrap(() => s.portScanService.scanPortRange(host, startPort, endPort, concurrency))(),
    );

    server.registerTool(
      "get_arp_table",
      {
        description:
          "Reads the local OS ARP cache (IP-to-MAC mappings) for devices seen on the LAN.",
        inputSchema: z.object({}),
      },
      wrap(() => s.arpService.getArpTable()),
    );

    server.registerTool(
      "get_active_connections",
      {
        description:
          "Lists active TCP/UDP connections via netstat, optionally filtered by local port.",
        inputSchema: z.object({ filterPort: z.number().optional() }),
      },
      async ({ filterPort }: { filterPort?: number }) =>
        await wrap(() => s.connectionService.getActiveConnections(filterPort))(),
    );

    server.registerTool(
      "check_http_reachability",
      {
        description:
          "Checks if an HTTP(S) endpoint is reachable and reports status code and latency.",
        inputSchema: z.object({ url: z.string(), timeoutMs: z.number().optional() }),
      },
      async ({ url, timeoutMs }: { url: string; timeoutMs?: number }) =>
        await wrap(() => s.httpCheckService.checkReachability(url, timeoutMs))(),
    );
  }
}
