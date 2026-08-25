import dns from "dns/promises";
import { isValidHostname, isValidIPv4 } from "../utils/validators.js";
import { DnsLookupResult, ReverseDnsResult } from "../types/index.js";

export interface IDnsService {
  resolveHost(hostname: string): Promise<DnsLookupResult>;
  reverseLookup(ip: string): Promise<ReverseDnsResult>;
}

export class DnsService implements IDnsService {
  public async resolveHost(hostname: string): Promise<DnsLookupResult> {
    if (!isValidHostname(hostname)) {
      throw new Error("Invalid hostname provided.");
    }

    const addresses = await dns.lookup(hostname, { all: true });
    return { hostname, addresses };
  }

  public async reverseLookup(ip: string): Promise<ReverseDnsResult> {
    if (!isValidIPv4(ip)) {
      throw new Error("Invalid IP address provided.");
    }

    try {
      const hostnames = await dns.reverse(ip);
      return { ip, hostnames };
    } catch {
      return { ip, hostnames: [] };
    }
  }
}
