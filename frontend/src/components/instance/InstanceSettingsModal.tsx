"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Coffee } from "lucide-react";
import {
  Button,
  Field,
  Input,
  Modal,
  Select,
  Switch,
  Tabs,
  Textarea
} from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { instanceApi, javaApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROUTES } from "@/lib/routes";
import type { InstanceDetail } from "@/types";

export function InstanceSettingsModal({
  open,
  onClose,
  daemonId,
  instance,
  onSaved
}: {
  open: boolean;
  onClose: () => void;
  daemonId: string;
  instance: InstanceDetail;
  onSaved: () => void;
}) {
  const router = useRouter();
  const { isAdmin } = useAuth();
  const { confirm, toast } = useDialog();

  const [tab, setTab] = useState("general");
  const [saving, setSaving] = useState(false);
  const [javaList, setJavaList] = useState<any[]>([]);
  const [cfg, setCfg] = useState(() => structuredClone(instance.config));

  useEffect(() => {
    if (open) {
      setCfg(structuredClone(instance.config));
      if (isAdmin) {
        javaApi
          .list(daemonId, instance.instanceUuid)
          .then((list) => setJavaList(Array.isArray(list) ? list : []))
          .catch(() => {});
      }
    }
  }, [open, instance, daemonId, isAdmin]);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (isAdmin) {
        await instanceApi.updateAdmin(daemonId, instance.instanceUuid, cfg);
      } else {
        await instanceApi.updateProtected(daemonId, instance.instanceUuid, {
          terminalOption: cfg.terminalOption,
          eventTask: cfg.eventTask,
          pingConfig: cfg.pingConfig,
          ie: cfg.ie,
          oe: cfg.oe,
          crlf: cfg.crlf
        });
      }
      toast.success("Instance settings saved");
      onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: `Delete "${instance.config.nickname}"?`,
      description: "This removes the instance configuration from the daemon.",
      confirmText: "Delete",
      danger: true
    });
    if (!ok) return;
    try {
      await instanceApi.batchDelete(daemonId, [instance.instanceUuid], false);
      toast.success("Instance deleted");
      onClose();
      router.replace(ROUTES.INSTANCES);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleSelectJava = async (id: string) => {
    try {
      await javaApi.use(daemonId, instance.instanceUuid, id);
      toast.success("Java runtime applied");
      onSaved();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Instance Configuration"
      description={instance.instanceUuid}
      size="lg"
      footer={
        <div className="flex w-full items-center justify-between">
          <div>
            {isAdmin && (
              <Button variant="danger" size="sm" onClick={handleDelete}>
                <Trash2 className="size-3.5" />
                Delete Instance
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" loading={saving} onClick={handleSave}>
              Save Changes
            </Button>
          </div>
        </div>
      }
    >
      <Tabs
        className="mb-4"
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: "general", label: "General" },
          ...(isAdmin ? [{ key: "docker", label: "Docker" }] : []),
          { key: "terminal", label: "Terminal & Events" },
          { key: "ping", label: "Ping & RCON" },
          ...(isAdmin ? [{ key: "java", label: "Java" }] : [])
        ]}
      />

      {tab === "general" && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Instance Name">
              <Input
                disabled={!isAdmin}
                value={cfg.nickname}
                onChange={(e) => setCfg({ ...cfg, nickname: e.target.value })}
              />
            </Field>
            <Field label="Process Mode">
              <Select
                disabled={!isAdmin}
                value={cfg.processType}
                onChange={(e) =>
                  setCfg({ ...cfg, processType: e.target.value as "general" | "docker" })
                }
              >
                <option value="general">Host Process (general)</option>
                <option value="docker">Docker Container</option>
              </Select>
            </Field>
          </div>

          <Field label="Start Command">
            <Textarea
              mono
              rows={2}
              disabled={!isAdmin}
              value={cfg.startCommand}
              onChange={(e) => setCfg({ ...cfg, startCommand: e.target.value })}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Stop Command">
              <Input
                mono
                disabled={!isAdmin}
                value={cfg.stopCommand}
                onChange={(e) => setCfg({ ...cfg, stopCommand: e.target.value })}
              />
            </Field>
            <Field label="Update Command">
              <Input
                mono
                disabled={!isAdmin}
                value={cfg.updateCommand || ""}
                onChange={(e) => setCfg({ ...cfg, updateCommand: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Working Directory">
            <Input
              mono
              disabled={!isAdmin}
              value={cfg.cwd}
              onChange={(e) => setCfg({ ...cfg, cwd: e.target.value })}
            />
          </Field>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Input Encoding">
              <Input
                mono
                value={cfg.ie}
                onChange={(e) => setCfg({ ...cfg, ie: e.target.value })}
              />
            </Field>
            <Field label="Output Encoding">
              <Input
                mono
                value={cfg.oe}
                onChange={(e) => setCfg({ ...cfg, oe: e.target.value })}
              />
            </Field>
            <Field label="Line Ending">
              <Select
                value={String(cfg.crlf)}
                onChange={(e) => setCfg({ ...cfg, crlf: Number(e.target.value) })}
              >
                <option value="1">LF (\n)</option>
                <option value="2">CRLF (\r\n)</option>
              </Select>
            </Field>
          </div>

          <Field label="Tags (comma-separated)">
            <Input
              disabled={!isAdmin}
              value={(cfg.tag || []).join(", ")}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  tag: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean)
                })
              }
            />
          </Field>
        </div>
      )}

      {tab === "docker" && isAdmin && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Image">
              <Input
                mono
                value={cfg.docker?.image || ""}
                onChange={(e) =>
                  setCfg({ ...cfg, docker: { ...cfg.docker, image: e.target.value } })
                }
              />
            </Field>
            <Field label="Container Name (optional)">
              <Input
                mono
                value={cfg.docker?.containerName || ""}
                onChange={(e) =>
                  setCfg({ ...cfg, docker: { ...cfg.docker, containerName: e.target.value } })
                }
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Memory Limit (MB)">
              <Input
                type="number"
                value={cfg.docker?.memory ?? 0}
                onChange={(e) =>
                  setCfg({ ...cfg, docker: { ...cfg.docker, memory: Number(e.target.value) } })
                }
              />
            </Field>
            <Field label="CPU Quota (%)">
              <Input
                type="number"
                value={cfg.docker?.cpuUsage ?? 0}
                onChange={(e) =>
                  setCfg({ ...cfg, docker: { ...cfg.docker, cpuUsage: Number(e.target.value) } })
                }
              />
            </Field>
            <Field label="Network Mode">
              <Input
                mono
                value={cfg.docker?.networkMode || "bridge"}
                onChange={(e) =>
                  setCfg({ ...cfg, docker: { ...cfg.docker, networkMode: e.target.value } })
                }
              />
            </Field>
          </div>

          <Field label="Port Mappings (one per line, e.g. 25565:25565/tcp)">
            <Textarea
              mono
              rows={3}
              value={(cfg.docker?.ports || []).join("\n")}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  docker: {
                    ...cfg.docker,
                    ports: e.target.value
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean)
                  }
                })
              }
            />
          </Field>

          <Field label="Extra Volumes (one per line, host:container)">
            <Textarea
              mono
              rows={2}
              value={(cfg.docker?.extraVolumes || []).join("\n")}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  docker: {
                    ...cfg.docker,
                    extraVolumes: e.target.value
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean)
                  }
                })
              }
            />
          </Field>

          <Field label="Environment Variables (one per line, KEY=VALUE)">
            <Textarea
              mono
              rows={3}
              value={(cfg.docker?.env || []).join("\n")}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  docker: {
                    ...cfg.docker,
                    env: e.target.value
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean)
                  }
                })
              }
            />
          </Field>
        </div>
      )}

      {tab === "terminal" && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-card bg-field p-3.5">
            <Switch
              checked={Boolean(cfg.terminalOption?.pty)}
              onChange={(v) =>
                setCfg({ ...cfg, terminalOption: { ...cfg.terminalOption, pty: v } })
              }
              label="Enable PTY (Interactive Terminal)"
            />
            <Switch
              checked={Boolean(cfg.terminalOption?.haveColor)}
              onChange={(v) =>
                setCfg({ ...cfg, terminalOption: { ...cfg.terminalOption, haveColor: v } })
              }
              label="ANSI Color Output"
            />
          </div>

          <div className="flex flex-col gap-3 rounded-card bg-field p-3.5">
            <Switch
              checked={Boolean(cfg.eventTask?.autoStart)}
              onChange={(v) =>
                setCfg({ ...cfg, eventTask: { ...cfg.eventTask, autoStart: v } })
              }
              label="Auto-start when daemon boots"
            />
            <Switch
              checked={Boolean(cfg.eventTask?.autoRestart)}
              onChange={(v) =>
                setCfg({ ...cfg, eventTask: { ...cfg.eventTask, autoRestart: v } })
              }
              label="Auto-restart on unexpected crash"
            />
          </div>
        </div>
      )}

      {tab === "ping" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Minecraft Ping IP">
              <Input
                mono
                value={cfg.pingConfig?.ip || ""}
                onChange={(e) =>
                  setCfg({ ...cfg, pingConfig: { ...cfg.pingConfig, ip: e.target.value } })
                }
                placeholder="127.0.0.1"
              />
            </Field>
            <Field label="Minecraft Ping Port">
              <Input
                type="number"
                value={cfg.pingConfig?.port ?? 25565}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    pingConfig: { ...cfg.pingConfig, port: Number(e.target.value) }
                  })
                }
              />
            </Field>
          </div>

          <div className="h-px bg-hairline-soft" />

          <Switch
            checked={Boolean(cfg.enableRcon)}
            onChange={(v) => setCfg({ ...cfg, enableRcon: v })}
            label="Enable RCON"
          />
          {cfg.enableRcon && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="RCON IP">
                <Input
                  mono
                  value={cfg.rconIp || "127.0.0.1"}
                  onChange={(e) => setCfg({ ...cfg, rconIp: e.target.value })}
                />
              </Field>
              <Field label="RCON Port">
                <Input
                  type="number"
                  value={cfg.rconPort ?? 25575}
                  onChange={(e) => setCfg({ ...cfg, rconPort: Number(e.target.value) })}
                />
              </Field>
              <Field label="RCON Password">
                <Input
                  type="password"
                  value={cfg.rconPassword || ""}
                  onChange={(e) => setCfg({ ...cfg, rconPassword: e.target.value })}
                />
              </Field>
            </div>
          )}
        </div>
      )}

      {tab === "java" && isAdmin && (
        <div className="flex flex-col gap-3">
          <p className="text-[12.5px] text-text-muted">
            Select a managed Java runtime installed on this daemon node.
          </p>
          {javaList.length === 0 ? (
            <div className="rounded-card bg-field p-4 text-[13px] text-text-muted text-center">
              No managed Java runtimes found on this daemon.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {javaList.map((j: any) => (
                <div
                  key={j.id || j.name}
                  className="flex items-center justify-between rounded-card border border-hairline-soft bg-field px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                      <Coffee className="size-3.5" />
                      {j.name}
                    </div>
                    <div className="text-[11.5px] font-mono text-text-muted truncate">
                      {j.path}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSelectJava(j.id || j.name)}
                  >
                    Use
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
