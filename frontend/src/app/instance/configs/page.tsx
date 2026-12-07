"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Code2, FileSliders, RefreshCw, Save, Search } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Spinner,
  Switch
} from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { CodeEditor } from "@/components/editor/CodeEditor";
import { fileApi, instanceApi } from "@/lib/api";
import { getInstanceConfigMap } from "@/lib/instanceConfigMap";
import { getInstancePresence } from "@/lib/instanceStatus";
import { useI18n } from "@/lib/i18n";
import type { InstanceDetail } from "@/types";

interface KnownConfigDef {
  file: string;
  type: string;
  configName: string;
  label: string;
}

const KNOWN_CONFIGS: KnownConfigDef[] = [
  { file: "server.properties", type: "properties", configName: "common/server.properties", label: "server.properties" },
  { file: "eula.txt", type: "properties", configName: "common/eula.txt", label: "eula.txt" },
  { file: "bukkit.yml", type: "yml", configName: "bukkit/bukkit.yml", label: "bukkit.yml" },
  { file: "spigot.yml", type: "yml", configName: "bukkit/spigot.yml", label: "spigot.yml" },
  { file: "paper.yml", type: "yml", configName: "paper/paper.yml", label: "paper.yml" },
  { file: "config/paper-global.yml", type: "yml", configName: "paper/paper-global.yml", label: "paper-global.yml" },
  { file: "config/paper-world-defaults.yml", type: "yml", configName: "paper/paper-world-defaults.yml", label: "paper-world-defaults.yml" },
  { file: "purpur.yml", type: "yml", configName: "purpur/purpur.yml", label: "purpur.yml" },
  { file: "pufferfish.yml", type: "yml", configName: "pufferfish/pufferfish.yml", label: "pufferfish.yml" },
  { file: "mohist-config/mohist.yml", type: "yml", configName: "mohist/mohist.yml", label: "mohist.yml" },
  { file: "leaves.yml", type: "yml", configName: "leaves/leaves.yml", label: "leaves.yml" },
  { file: "velocity.toml", type: "toml", configName: "velocity/velocity.toml", label: "velocity.toml" },
  { file: "config.yml", type: "yml", configName: "bungeecord/config.yml", label: "config.yml (BungeeCord / Geyser)" },
  { file: "config/fml.toml", type: "toml", configName: "forge/fml.toml", label: "fml.toml" },
  { file: "config/neoforge-server.toml", type: "toml", configName: "neoforge/neoforge-server.toml", label: "neoforge-server.toml" },
  { file: "config/neoforge-common.toml", type: "toml", configName: "neoforge/neoforge-common.toml", label: "neoforge-common.toml" },
  { file: "tshock/config.json", type: "json", configName: "tshock/config.json", label: "tshock/config.json" },
  { file: "serverconfig.txt", type: "properties", configName: "terraria/serverconfig.txt", label: "serverconfig.txt (Terraria)" }
];

/** Flatten nested config objects into dot-separated keys, matching legacy jsonToMap. */
function flattenConfig(
  obj: Record<string, any>,
  prefix = "",
  out: Record<string, any> = {}
): Record<string, any> {
  for (const [k, v] of Object.entries(obj || {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      flattenConfig(v, key, out);
    } else {
      out[key] = v;
    }
  }
  return out;
}

/** Rebuild nested config object from flat dot-separated keys while preserving original types. */
function setNestedValue(target: Record<string, any>, flatKey: string, value: any): Record<string, any> {
  const clone = structuredClone(target);
  if (flatKey in clone) {
    clone[flatKey] = value;
    return clone;
  }
  const parts = flatKey.split(".");
  let cursor: Record<string, any> = clone;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (typeof cursor[part] !== "object" || cursor[part] === null) {
      cursor[part] = {};
    }
    cursor = cursor[part];
  }
  cursor[parts[parts.length - 1]] = value;
  return clone;
}

function lookupDescription(schema: Record<string, any> | undefined, flatKey: string): string {
  if (!schema) return "";
  if (typeof schema[flatKey] === "string") return schema[flatKey];
  const parts = flatKey.split(".");
  let cursor: any = schema;
  for (const part of parts) {
    if (cursor && typeof cursor === "object" && part in cursor) {
      cursor = cursor[part];
    } else {
      return "";
    }
  }
  return typeof cursor === "string" ? cursor : "";
}

function ConfigsWorkspace() {
  const params = useSearchParams();
  const daemonId = params.get("daemonId") || "";
  const instanceId = params.get("instanceId") || "";
  const { t } = useI18n();
  const { toast } = useDialog();

  const configMap = useMemo(() => getInstanceConfigMap(t), [t]);

  const [instance, setInstance] = useState<InstanceDetail | null>(null);
  const [available, setAvailable] = useState<KnownConfigDef[]>([]);
  const [loading, setLoading] = useState(true);

  // Active structured editor state
  const [activeCfg, setActiveCfg] = useState<KnownConfigDef | null>(null);
  const [configObj, setConfigObj] = useState<Record<string, any> | null>(null);
  const [loadingCfg, setLoadingCfg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filterText, setFilterText] = useState("");

  // Optional raw editor modal
  const [rawOpen, setRawOpen] = useState(false);
  const [rawText, setRawText] = useState("");
  const [savingRaw, setSavingRaw] = useState(false);

  const loadList = useCallback(async () => {
    if (!daemonId || !instanceId) return;
    setLoading(true);
    try {
      const [info, checks] = await Promise.all([
        instanceApi.info(daemonId, instanceId),
        instanceApi.configFileList(
          daemonId,
          instanceId,
          KNOWN_CONFIGS.map((c) => c.file)
        )
      ]);
      setInstance(info);
      const present = new Set((checks || []).filter((c) => c.check).map((c) => c.file));
      setAvailable(KNOWN_CONFIGS.filter((c) => present.has(c.file)));
    } catch (err: any) {
      toast.error(err.message || "Failed to scan config files");
    } finally {
      setLoading(false);
    }
  }, [daemonId, instanceId, toast]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const openConfig = async (cfg: KnownConfigDef) => {
    setActiveCfg(cfg);
    setFilterText("");
    setLoadingCfg(true);
    setConfigObj(null);
    try {
      const parsed = await instanceApi.getConfigFile(daemonId, instanceId, cfg.file, cfg.type);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        setConfigObj(parsed);
      } else {
        setConfigObj({});
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load config file");
      setActiveCfg(null);
    } finally {
      setLoadingCfg(false);
    }
  };

  const handleSaveStructured = useCallback(async () => {
    if (!activeCfg || !configObj) return;
    setSaving(true);
    try {
      await instanceApi.updateConfigFile(
        daemonId,
        instanceId,
        activeCfg.file,
        activeCfg.type,
        configObj
      );
      toast.success("Configuration saved");
    } catch (err: any) {
      toast.error(err.message || "Failed to save configuration");
    } finally {
      setSaving(false);
    }
  }, [activeCfg, configObj, daemonId, instanceId, toast]);

  // Ctrl+S shortcut in structured editor
  useEffect(() => {
    if (!activeCfg || rawOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void handleSaveStructured();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeCfg, rawOpen, handleSaveStructured]);

  const openRawModal = async () => {
    if (!activeCfg) return;
    try {
      const text = await fileApi.readFile(daemonId, instanceId, `/${activeCfg.file}`);
      setRawText(typeof text === "string" ? text : "");
      setRawOpen(true);
    } catch (err: any) {
      toast.error(err.message || "Unable to read raw file");
    }
  };

  const handleSaveRaw = async () => {
    if (!activeCfg) return;
    setSavingRaw(true);
    try {
      await fileApi.writeFile(daemonId, instanceId, `/${activeCfg.file}`, rawText);
      toast.success("Raw file saved");
      setRawOpen(false);
      await openConfig(activeCfg);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSavingRaw(false);
    }
  };

  const flatEntries = useMemo(() => {
    if (!configObj) return [];
    const flat = flattenConfig(configObj);
    const schema = activeCfg ? configMap[activeCfg.configName]?.config : undefined;
    const q = filterText.trim().toLowerCase();
    return Object.entries(flat)
      .map(([key, value]) => ({
        key,
        value,
        desc: lookupDescription(schema, key)
      }))
      .filter(
        (item) =>
          !q ||
          item.key.toLowerCase().includes(q) ||
          item.desc.toLowerCase().includes(q) ||
          String(item.value ?? "")
            .toLowerCase()
            .includes(q)
      );
  }, [activeCfg, configMap, configObj, filterText]);

  const st = getInstancePresence(instance?.status);
  const activeMeta = activeCfg ? configMap[activeCfg.configName] : undefined;

  return (
    <AppShell
      title={activeCfg ? activeCfg.file : t("TXT_CODE_d07742fe") || "Config Files"}
      subtitle={
        activeCfg
          ? `${flatEntries.length} options`
          : `${available.length} detected`
      }
      instanceContext={{
        daemonId,
        instanceId,
        name: instance?.config?.nickname || instanceId.slice(0, 10),
        status: st.presence,
        statusLabel: st.label
      }}
      actions={
        activeCfg ? (
          <>
            <Button variant="outline" size="sm" onClick={() => setActiveCfg(null)}>
              <ArrowLeft className="size-3.5" />
              Back
            </Button>
            <Button variant="outline" size="sm" onClick={openRawModal}>
              <Code2 className="size-3.5" />
              Raw File
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={saving}
              onClick={() => void handleSaveStructured()}
            >
              <Save className="size-3.5" />
              Save
            </Button>
          </>
        ) : (
          <Button variant="outline" size="sm" onClick={() => void loadList()}>
            <RefreshCw className="size-3.5" />
            Rescan
          </Button>
        )
      }
    >
      {activeCfg ? (
        loadingCfg ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {activeMeta?.desc && (
              <Card padding="sm" className="text-[13px] text-ink-soft leading-[1.5]">
                {activeMeta.desc}
              </Card>
            )}

            <div className="relative max-w-[360px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-text-muted" />
              <Input
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Search setting key or description..."
                className="pl-9"
              />
            </div>

            {flatEntries.length === 0 ? (
              <EmptyState title="No matching configuration options" />
            ) : (
              <Card padding="none" className="divide-y divide-hairline-soft overflow-hidden">
                {flatEntries.map(({ key, value, desc }) => {
                  const isBool =
                    typeof value === "boolean" ||
                    value === "true" ||
                    value === "false";
                  const boolVal =
                    typeof value === "boolean" ? value : value === "true";

                  return (
                    <div
                      key={key}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 hover:bg-ink/4 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-mono text-[13px] font-semibold text-ink break-all">
                          {key}
                        </div>
                        {desc && (
                          <div className="mt-0.5 text-[12.5px] text-text-muted leading-[1.45]">
                            {desc}
                          </div>
                        )}
                      </div>

                      <div className="w-full sm:w-[260px] shrink-0 flex sm:justify-end">
                        {isBool ? (
                          <Switch
                            checked={boolVal}
                            onChange={(next) => {
                              if (!configObj) return;
                              const nextVal =
                                typeof value === "boolean" ? next : String(next);
                              setConfigObj(setNestedValue(configObj, key, nextVal));
                            }}
                            label={boolVal ? "true" : "false"}
                          />
                        ) : Array.isArray(value) ? (
                          <Input
                            mono
                            value={value.join(", ")}
                            onChange={(e) => {
                              if (!configObj) return;
                              const arr = e.target.value
                                .split(",")
                                .map((s) => s.trim())
                                .filter(Boolean);
                              setConfigObj(setNestedValue(configObj, key, arr));
                            }}
                          />
                        ) : (
                          <Input
                            mono
                            type={typeof value === "number" ? "number" : "text"}
                            value={value === null || value === undefined ? "" : String(value)}
                            onChange={(e) => {
                              if (!configObj) return;
                              const nextVal =
                                typeof value === "number"
                                  ? e.target.value === ""
                                    ? 0
                                    : Number(e.target.value)
                                  : e.target.value;
                              setConfigObj(setNestedValue(configObj, key, nextVal));
                            }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </Card>
            )}
          </div>
        )
      ) : loading ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : available.length === 0 ? (
        <EmptyState
          title="No recognized config files found"
          description="You can still edit any configuration file directly in the File Manager."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {available.map((cfg) => (
            <Card
              key={cfg.file}
              className="flex flex-col justify-between gap-3 hover:border-hairline transition-colors cursor-pointer"
              onClick={() => void openConfig(cfg)}
            >
              <div className="flex items-start gap-2.5">
                <FileSliders className="size-4 mt-0.5 text-text-muted shrink-0" />
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-ink truncate">{cfg.label}</div>
                  <div className="text-[12px] font-mono text-text-muted truncate">{cfg.file}</div>
                  {configMap[cfg.configName]?.desc && (
                    <p className="mt-1 text-[12px] text-text-muted line-clamp-2">
                      {configMap[cfg.configName].desc}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <Badge variant="outline">{cfg.type}</Badge>
                <span className="text-[12px] font-semibold text-ink">Configure →</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={rawOpen}
        onClose={() => setRawOpen(false)}
        title={activeCfg?.file || "Raw File"}
        size="xl"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setRawOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" loading={savingRaw} onClick={handleSaveRaw}>
              <Save className="size-3.5" />
              Save Raw File
            </Button>
          </>
        }
      >
        <CodeEditor
          value={rawText}
          onChange={setRawText}
          filename={activeCfg?.file}
          height="500px"
        />
      </Modal>
    </AppShell>
  );
}

export default function InstanceConfigsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh w-screen items-center justify-center bg-canvas">
          <Spinner />
        </div>
      }
    >
      <ConfigsWorkspace />
    </Suspense>
  );
}
