"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { io, type Socket } from "socket.io-client";
import {
  Play,
  Square,
  RotateCw,
  Skull,
  Download,
  Settings,
  Send,
  Trash2
} from "lucide-react";
import "@xterm/xterm/css/xterm.css";
import { AppShell } from "@/components/shell/AppShell";
import { Badge, Button, Card, IconButton, Spinner } from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { InstanceSettingsModal } from "@/components/instance/InstanceSettingsModal";
import { instanceApi } from "@/lib/api";
import { getInstancePresence } from "@/lib/instanceStatus";
import { resolveDaemonEndpoint } from "@/lib/protocol";
import { useAppearance } from "@/lib/appearance";
import { INSTANCE_STATUS, type InstanceDetail } from "@/types";

function formatMem(bytes?: number) {
  if (!bytes) return "0 MB";
  return `${(bytes / (1024 * 1024)).toFixed(0)} MB`;
}

function ConsoleWorkspace() {
  const params = useSearchParams();
  const daemonId = params.get("daemonId") || "";
  const instanceId = params.get("instanceId") || "";

  const { derived } = useAppearance();
  const { confirm, toast } = useDialog();

  const [instance, setInstance] = useState<InstanceDetail | null>(null);
  const [connected, setConnected] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [command, setCommand] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [actionLoading, setActionLoading] = useState(false);

  const termHostRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<any>(null);
  const fitRef = useRef<any>(null);
  const socketRef = useRef<Socket | null>(null);

  const fetchInfo = useCallback(async () => {
    if (!daemonId || !instanceId) return;
    try {
      const info = await instanceApi.info(daemonId, instanceId);
      setInstance(info);
    } catch (err: any) {
      toast.error(err.message || "Failed to load instance");
    }
  }, [daemonId, instanceId, toast]);

  useEffect(() => {
    void fetchInfo();
  }, [fetchInfo]);

  // Initialize xterm.js + Socket.IO stream
  useEffect(() => {
    if (!daemonId || !instanceId) return;
    let disposed = false;
    let ro: ResizeObserver | null = null;
    let detailTimer: ReturnType<typeof setInterval> | null = null;

    (async () => {
      const [{ Terminal }, { FitAddon }, { Unicode11Addon }] = await Promise.all([
        import("@xterm/xterm"),
        import("@xterm/addon-fit"),
        import("@xterm/addon-unicode11")
      ]);
      if (disposed || !termHostRef.current) return;

      const term = new Terminal({
        allowProposedApi: true,
        convertEol: true,
        cursorBlink: true,
        fontSize: 13,
        lineHeight: 1.38,
        fontFamily:
          '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        theme: {
          background: "#00000000",
          foreground: derived.isDark ? "#f5f5f5" : "#141414",
          cursor: derived.isDark ? "#f5f5f5" : "#141414",
          selectionBackground: derived.isDark ? "rgba(245,245,245,0.22)" : "rgba(20,20,20,0.18)"
        }
      });

      const fit = new FitAddon();
      const unicode11 = new Unicode11Addon();
      term.loadAddon(fit);
      term.loadAddon(unicode11);
      term.unicode.activeVersion = "11";
      term.open(termHostRef.current);
      fit.fit();

      termRef.current = term;
      fitRef.current = fit;

      // Load recent log history first
      try {
        const logText = await instanceApi.outputLog(daemonId, instanceId);
        if (!disposed && logText) {
          term.write(logText);
        }
      } catch {
        // ignore if empty
      }

      // Connect daemon Socket.IO stream
      try {
        const channel = await instanceApi.streamChannel(daemonId, instanceId);
        if (disposed) return;
        const { baseUrl, prefix } = resolveDaemonEndpoint(channel, "ws");
        const socket = io(baseUrl, {
          path: `${prefix}/socket.io`,
          multiplex: false,
          reconnection: true,
          reconnectionAttempts: 5,
          timeout: 30000
        });
        socketRef.current = socket;

        socket.on("connect", () => {
          socket.emit("stream/auth", {
            data: { password: channel.password }
          });
        });

        socket.on("connect_error", (err) => {
          setConnected(false);
          term.writeln(`\r\n[Socket error] ${err?.message || "Connection failed"}`);
        });

        socket.on("stream/auth", (packet: any) => {
          if (packet?.data === true) {
            setConnected(true);
            fit.fit();
            socket.emit("stream/resize", {
              data: { h: term.rows, w: term.cols }
            });
            socket.emit("stream/detail", {});
            if (detailTimer) clearInterval(detailTimer);
            detailTimer = setInterval(() => {
              if (socket.connected) socket.emit("stream/detail", {});
            }, 2000);
          } else {
            term.writeln("\r\n[Auth error] Daemon stream authentication failed");
          }
        });

        socket.on("instance/stdout", (packet: any) => {
          const text = packet?.data?.text ?? (typeof packet?.data === "string" ? packet.data : "");
          if (text) {
            term.write(text);
          }
        });

        socket.on("stream/detail", (packet: any) => {
          if (packet?.data) {
            setInstance(packet.data as InstanceDetail);
          }
        });

        socket.on("disconnect", () => {
          setConnected(false);
          if (detailTimer) {
            clearInterval(detailTimer);
            detailTimer = null;
          }
        });

        term.onData((data: string) => {
          if (socket.connected) {
            socket.emit("stream/write", { data: { input: data } });
          }
        });

        ro = new ResizeObserver(() => {
          fit.fit();
          if (socket.connected) {
            socket.emit("stream/resize", {
              data: { h: term.rows, w: term.cols }
            });
          }
        });
        ro.observe(termHostRef.current);
      } catch (err: any) {
        if (!disposed) {
          term.writeln(`\r\n[Connection error] ${err?.message || "Unable to connect to daemon"}`);
        }
      }
    })();

    return () => {
      disposed = true;
      if (detailTimer) clearInterval(detailTimer);
      ro?.disconnect();
      socketRef.current?.disconnect();
      socketRef.current = null;
      termRef.current?.dispose();
      termRef.current = null;
    };
  }, [daemonId, instanceId]);

  // Sync terminal foreground color when theme toggles
  useEffect(() => {
    if (!termRef.current) return;
    termRef.current.options.theme = {
      background: "#00000000",
      foreground: derived.isDark ? "#f5f5f5" : "#141414",
      cursor: derived.isDark ? "#f5f5f5" : "#141414",
      selectionBackground: derived.isDark ? "rgba(245,245,245,0.22)" : "rgba(20,20,20,0.18)"
    };
  }, [derived.isDark]);

  const sendCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = command;
    if (!socketRef.current?.connected) {
      toast.error("Terminal is not connected");
      return;
    }
    socketRef.current.emit("stream/input", { data: { command: cmd } });
    if (cmd.trim()) {
      setHistory((prev) => [cmd, ...prev.slice(0, 49)]);
    }
    setCommand("");
    setHistoryIdx(-1);
  };

  const runAction = async (type: "open" | "stop" | "restart" | "kill" | "update") => {
    if (type === "kill") {
      const ok = await confirm({
        title: "Force kill instance?",
        description: "Unsaved server state may be lost.",
        confirmText: "Kill",
        danger: true
      });
      if (!ok) return;
    }
    setActionLoading(true);
    try {
      if (type === "open") await instanceApi.open(daemonId, instanceId);
      else if (type === "stop") await instanceApi.stop(daemonId, instanceId);
      else if (type === "restart") await instanceApi.restart(daemonId, instanceId);
      else if (type === "kill") await instanceApi.kill(daemonId, instanceId);
      else if (type === "update") await instanceApi.asyncTask(daemonId, instanceId, "update");
      toast.success(`Command "${type}" sent`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const st = getInstancePresence(instance?.status);
  const isRunning = instance?.status === INSTANCE_STATUS.RUNNING;
  const isStopped = instance?.status === INSTANCE_STATUS.STOPPED;

  return (
    <AppShell
      title={instance?.config?.nickname || "Console"}
      subtitle={connected ? "Live stream connected" : "Connecting..."}
      noPadding
      instanceContext={
        daemonId && instanceId
          ? {
              daemonId,
              instanceId,
              name: instance?.config?.nickname || instanceId.slice(0, 10),
              status: st.presence,
              statusLabel: st.label
            }
          : undefined
      }
      actions={
        <>
          {isStopped ? (
            <Button
              variant="primary"
              size="sm"
              loading={actionLoading}
              onClick={() => runAction("open")}
            >
              <Play className="size-3.5" />
              Start
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              loading={actionLoading}
              onClick={() => runAction("stop")}
            >
              <Square className="size-3.5" />
              Stop
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            loading={actionLoading}
            onClick={() => runAction("restart")}
          >
            <RotateCw className="size-3.5" />
            Restart
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={isStopped}
            onClick={() => runAction("kill")}
          >
            <Skull className="size-3.5" />
            Kill
          </Button>
          {instance?.config?.updateCommand && (
            <Button variant="outline" size="sm" onClick={() => runAction("update")}>
              <Download className="size-3.5" />
              Update
            </Button>
          )}
          <IconButton aria-label="Settings" size="sm" onClick={() => setSettingsOpen(true)}>
            <Settings className="size-4" />
          </IconButton>
        </>
      }
    >
      <div className="flex flex-1 min-h-0 gap-2">
        {/* Terminal + Composer Column */}
        <div className="flex flex-1 min-w-0 flex-col gap-2">
          <div className="relative flex-1 min-h-0 rounded-card border border-hairline-soft bg-block-soft ac-glass overflow-hidden">
            <div ref={termHostRef} className="h-full w-full" />
            <IconButton
              aria-label="Clear terminal"
              size="sm"
              onClick={() => termRef.current?.clear()}
              className="absolute top-2 right-2 bg-canvas-soft/80"
            >
              <Trash2 className="size-3.5" />
            </IconButton>
          </div>

          {/* Composer bar (DESIGN.md §11.2) */}
          <form
            onSubmit={sendCommand}
            className="flex items-center gap-2 rounded-card bg-field ac-glass px-2.5 py-1.5"
          >
            <span className="font-mono text-[13px] text-text-muted select-none">&gt;</span>
            <input
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "ArrowUp" && history.length > 0) {
                  e.preventDefault();
                  const next = Math.min(history.length - 1, historyIdx + 1);
                  setHistoryIdx(next);
                  setCommand(history[next] || "");
                } else if (e.key === "ArrowDown") {
                  e.preventDefault();
                  if (historyIdx <= 0) {
                    setHistoryIdx(-1);
                    setCommand("");
                  } else {
                    const next = historyIdx - 1;
                    setHistoryIdx(next);
                    setCommand(history[next] || "");
                  }
                }
              }}
              placeholder={isRunning ? "Send command to instance..." : "Instance is stopped"}
              className="flex-1 bg-transparent py-1.5 text-[13.5px] font-mono text-ink placeholder:text-text-muted"
            />
            <button
              type="submit"
              aria-label="Send command"
              className="flex size-8 items-center justify-center rounded-pill bg-primary text-on-primary cursor-pointer hover:opacity-90 transition-opacity"
            >
              <Send className="size-3.5" />
            </button>
          </form>
        </div>

        {/* Right Info Panel (Desktop only, 240px, DESIGN.md §10.1) */}
        <aside className="hidden xl:flex w-[240px] shrink-0 flex-col gap-2">
          <Card padding="sm" className="flex flex-col gap-2.5">
            <div className="text-[12px] font-semibold uppercase tracking-[0.04em] text-text-muted">
              Telemetry
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-card bg-field p-2.5">
                <div className="text-[11px] text-text-muted">CPU</div>
                <div className="mt-0.5 text-[15px] font-[652] font-mono text-ink">
                  {instance?.info?.cpuUsage !== undefined
                    ? `${Math.round(instance.info.cpuUsage)}%`
                    : instance?.processInfo
                      ? `${Math.round(instance.processInfo.cpu)}%`
                      : "—"}
                </div>
              </div>
              <div className="rounded-card bg-field p-2.5">
                <div className="text-[11px] text-text-muted">Memory</div>
                <div className="mt-0.5 text-[15px] font-[652] font-mono text-ink">
                  {formatMem(instance?.info?.memoryUsage ?? instance?.processInfo?.memory)}
                </div>
              </div>
            </div>

            {instance?.info && instance.info.maxPlayers > 0 && (
              <div className="rounded-card bg-field p-2.5">
                <div className="text-[11px] text-text-muted">Players</div>
                <div className="mt-0.5 text-[14px] font-semibold font-mono text-ink">
                  {instance.info.currentPlayers} / {instance.info.maxPlayers}
                </div>
                {instance.info.version && (
                  <div className="text-[11px] text-text-muted truncate">{instance.info.version}</div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-1.5 text-[12px] pt-1 border-t border-hairline-soft">
              <div className="flex justify-between">
                <span className="text-text-muted">Mode</span>
                <Badge variant="outline">{instance?.config?.processType || "general"}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Started</span>
                <span className="font-mono text-ink">{instance?.started ?? 0}x</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Encoding</span>
                <span className="font-mono text-ink">
                  {instance?.config?.ie || "utf8"} / {instance?.config?.oe || "utf8"}
                </span>
              </div>
            </div>
          </Card>

          {instance?.info?.allocatedPorts && instance.info.allocatedPorts.length > 0 && (
            <Card padding="sm">
              <div className="text-[12px] font-semibold uppercase tracking-[0.04em] text-text-muted mb-2">
                Ports
              </div>
              <div className="flex flex-col gap-1">
                {instance.info.allocatedPorts.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-[12px] font-mono"
                  >
                    <span className="text-ink">
                      {p.host} → {p.container}
                    </span>
                    <Badge variant="outline">{p.protocol}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </aside>
      </div>

      {instance && (
        <InstanceSettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          daemonId={daemonId}
          instance={instance}
          onSaved={() => void fetchInfo()}
        />
      )}
    </AppShell>
  );
}

export default function InstanceConsolePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh w-screen items-center justify-center bg-canvas">
          <Spinner />
        </div>
      }
    >
      <ConsoleWorkspace />
    </Suspense>
  );
}
