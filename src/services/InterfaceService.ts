import os from "os";
import { InterfaceInfo } from "../types/index.js";

export interface IInterfaceService {
  getLocalInterfaces(): InterfaceInfo[];
}

export class InterfaceService implements IInterfaceService {
  public getLocalInterfaces(): InterfaceInfo[] {
    const interfaces = os.networkInterfaces();
    const details: InterfaceInfo[] = [];

    for (const name of Object.keys(interfaces)) {
      const netInterface = interfaces[name];
      if (!netInterface) continue;

      for (const net of netInterface) {
        if (net.family === "IPv4" && !net.internal) {
          details.push({
            name,
            address: net.address,
            netmask: net.netmask,
            family: net.family,
            mac: net.mac,
          });
        }
      }
    }

    return details;
  }
}
