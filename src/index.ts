import { createMcpExpressApp } from "@modelcontextprotocol/express";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { PingoMcpController, PingoServices } from "./controllers/PingoMcpController.js";
import { InterfaceService } from "./services/InterfaceService.js";
import { PingService } from "./services/PingService.js";
import { TracerouteService } from "./services/TracerouteService.js";
import { DnsService } from "./services/DnsService.js";
import { PortScanService } from "./services/PortScanService.js";
import { ArpService } from "./services/ArpService.js";
import { ConnectionService } from "./services/ConnectionService.js";
import { HttpCheckService } from "./services/HttpCheckService.js";

class App {
  private readonly app: any;
  private readonly port: number;
  private readonly mcpController: PingoMcpController;

  constructor(port: number) {
    this.app = createMcpExpressApp();
    this.port = port;

    const services: PingoServices = {
      interfaceService: new InterfaceService(),
      pingService: new PingService(),
      tracerouteService: new TracerouteService(),
      dnsService: new DnsService(),
      portScanService: new PortScanService(),
      arpService: new ArpService(),
      connectionService: new ConnectionService(),
      httpCheckService: new HttpCheckService(),
    };

    this.mcpController = new PingoMcpController(services);
    this.initializeRoutingEngine();
  }

  private initializeRoutingEngine(): void {
    const mcpHandler = createMcpHandler(() => this.mcpController.buildServerInstance());
    const nodeHandler = toNodeHandler(mcpHandler);
    this.app.all("/mcp", (req: any, res: any) => void nodeHandler(req, res, req.body));
  }

  public run(): void {
    this.app.listen(this.port, () =>
      console.log(`-> Running Target Server Route: http://localhost:${this.port}/mcp`),
    );
  }
}

const container = new App(3000);
container.run();
