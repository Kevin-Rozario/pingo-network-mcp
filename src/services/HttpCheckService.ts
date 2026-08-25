import { HttpCheckResult } from "../types/index.js";

export interface IHttpCheckService {
  checkReachability(url: string, timeoutMs?: number): Promise<HttpCheckResult>;
}

export class HttpCheckService implements IHttpCheckService {
  public async checkReachability(url: string, timeoutMs = 5000): Promise<HttpCheckResult> {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw new Error("Invalid URL provided.");
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Only http:// and https:// URLs are supported.");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const start = Date.now();

    try {
      const response = await fetch(parsed, { method: "GET", signal: controller.signal });
      return {
        url,
        reachable: response.ok || response.status < 500,
        statusCode: response.status,
        latencyMs: Date.now() - start,
      };
    } catch (error: any) {
      return { url, reachable: false, error: error.message };
    } finally {
      clearTimeout(timer);
    }
  }
}
