export interface InterfaceInfo {
  name: string;
  address: string;
  netmask: string;
  family: string;
  mac?: string;
}

export interface PingResult {
  host: string;
  alive: boolean;
  latencyMs?: number;
  raw?: string;
  error?: string;
}

export interface PingSweepResult {
  cidr: string;
  aliveHosts: PingResult[];
  scannedCount: number;
  durationMs: number;
}

export interface TracerouteResult {
  target: string;
  raw: string;
  hopCount: number;
}

export interface DnsLookupResult {
  hostname: string;
  addresses: { address: string; family: number }[];
}

export interface ReverseDnsResult {
  ip: string;
  hostnames: string[];
}

export interface PortCheckResult {
  host: string;
  port: number;
  open: boolean;
  latencyMs?: number;
}

export interface PortScanResult {
  host: string;
  openPorts: number[];
  scannedRange: { start: number; end: number };
  durationMs: number;
}

export interface ArpEntry {
  ip: string;
  mac: string;
  raw: string;
}

export interface HttpCheckResult {
  url: string;
  reachable: boolean;
  statusCode?: number;
  latencyMs?: number;
  error?: string;
}
