export type RemoteMappingEntry = {
  from: { addr: string; prefix: string };
  to: { addr: string; prefix: string };
};

export function removeTrail(origin: string, trail: string): string {
  if (origin.endsWith(trail)) return origin.slice(0, -trail.length);
  return origin;
}

export function deleteWebsocketHeader(wsAddr = ""): string {
  const lower = wsAddr.toLowerCase();
  if (lower.startsWith("ws://")) return wsAddr.slice(5);
  if (lower.startsWith("wss://")) return wsAddr.slice(6);
  return wsAddr;
}

export function deleteHttpHeader(addr = ""): string {
  const lower = addr.toLowerCase();
  if (lower.startsWith("http://")) return addr.slice(7);
  if (lower.startsWith("https://")) return addr.slice(8);
  return addr;
}

export function mapDaemonAddress(remoteMappings?: RemoteMappingEntry[]) {
  if (!remoteMappings || typeof window === "undefined") return undefined;
  const loc = window.location;
  let addr = loc.host;
  if (loc.port === "") {
    if (loc.protocol === "http:") addr = `${addr}:80`;
    if (loc.protocol === "https:") addr = `${addr}:443`;
  }
  const match = remoteMappings.find(
    (entry) =>
      entry.from.addr === addr &&
      removeTrail(entry.from.prefix, "/") === removeTrail(loc.pathname, "/")
  );
  return match?.to;
}

export function parseForwardAddress(addr: string, require: "http" | "ws"): string {
  const winProto = typeof window !== "undefined" ? window.location.protocol : "http:";
  const winHost = typeof window !== "undefined" ? window.location.hostname : "localhost";

  let protocol = `${winProto}//`;
  const lower = addr.toLowerCase();

  if (require === "http") {
    if (lower.startsWith("ws://") || lower.startsWith("http://")) protocol = "http://";
    else if (lower.startsWith("wss://") || lower.startsWith("https://")) protocol = "https://";
    else protocol = winProto === "https:" ? "https://" : "http://";
  } else {
    if (lower.startsWith("http://") || lower.startsWith("ws://")) protocol = "ws://";
    else if (lower.startsWith("https://") || lower.startsWith("wss://")) protocol = "wss://";
    else protocol = winProto === "https:" ? "wss://" : "ws://";
  }

  const stripped = deleteWebsocketHeader(deleteHttpHeader(addr));
  let daemonPort: number | null = null;
  let onlyAddr = stripped;

  if (stripped.split(":").length === 2) {
    onlyAddr = stripped.split(":")[0];
    daemonPort = parseInt(stripped.split(":")[1].split("/")[0], 10);
    if (Number.isNaN(daemonPort)) {
      throw new Error(`Invalid daemon address port: ${addr}`);
    }
  }

  const slashIdx = stripped.indexOf("/");
  const path = slashIdx !== -1 ? stripped.slice(slashIdx) : "";
  const checkAddr = onlyAddr.toLowerCase();

  if (checkAddr.startsWith("localhost") || checkAddr.startsWith("127.0.0.")) {
    return `${protocol}${winHost}${daemonPort ? `:${daemonPort}` : ""}${path}`;
  }
  return `${protocol}${onlyAddr}${daemonPort ? `:${daemonPort}` : ""}${path}`;
}

export function resolveDaemonEndpoint(
  cfg: { addr: string; prefix?: string; remoteMappings?: RemoteMappingEntry[] },
  require: "http" | "ws"
): { baseUrl: string; prefix: string } {
  const mapped = mapDaemonAddress(cfg.remoteMappings);
  const rawAddr = mapped?.addr || cfg.addr;
  const prefix = removeTrail(mapped?.prefix ?? cfg.prefix ?? "", "/");
  const baseUrl = removeTrail(parseForwardAddress(rawAddr, require), "/");
  return { baseUrl, prefix };
}
