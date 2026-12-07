"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RefreshCw, Search, Trash2, Download } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  IconButton,
  Input,
  Select,
  Spinner,
  Switch,
  TableHead,
  TableRow,
  Tabs,
  Td,
  Th
} from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { instanceApi, modApi } from "@/lib/api";
import { getInstancePresence } from "@/lib/instanceStatus";
import type { InstanceDetail } from "@/types";

function ModsWorkspace() {
  const params = useSearchParams();
  const daemonId = params.get("daemonId") || "";
  const instanceId = params.get("instanceId") || "";
  const { confirm, toast } = useDialog();

  const [instance, setInstance] = useState<InstanceDetail | null>(null);
  const [tab, setTab] = useState("local");
  const [mods, setMods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Search state
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("modrinth");
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  const loadLocal = useCallback(async () => {
    if (!daemonId || !instanceId) return;
    setLoading(true);
    try {
      const [info, res] = await Promise.all([
        instanceApi.info(daemonId, instanceId),
        modApi.list({ daemonId, uuid: instanceId, page: 1, pageSize: 100 })
      ]);
      setInstance(info);
      setMods(res?.mods || []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [daemonId, instanceId, toast]);

  useEffect(() => {
    void loadLocal();
  }, [loadLocal]);

  const handleToggle = async (fileName: string) => {
    try {
      await modApi.toggle({ daemonId, uuid: instanceId, fileName });
      void loadLocal();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (fileName: string) => {
    const ok = await confirm({
      title: `Delete "${fileName}"?`,
      confirmText: "Delete",
      danger: true
    });
    if (!ok) return;
    try {
      await modApi.remove({ daemonId, uuid: instanceId, fileName });
      toast.success("Removed");
      void loadLocal();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearching(true);
    try {
      const res = await modApi.search({ query: query.trim(), source, limit: 20, offset: 0 });
      setResults(res?.mods || []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSearching(false);
    }
  };

  const handleQuickDownload = async (mod: any) => {
    try {
      const versions = await modApi.versions({
        projectId: mod.id || mod.projectId,
        source: mod.source || source
      });
      const latest = Array.isArray(versions) ? versions[0] : null;
      const file = latest?.files?.[0];
      if (!file?.url) {
        toast.error("No downloadable version found");
        return;
      }
      await modApi.download({
        daemonId,
        uuid: instanceId,
        url: file.url,
        fileName: file.filename || `${mod.title}.jar`
      });
      toast.success(`Downloading ${mod.title}`);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const st = getInstancePresence(instance?.status);

  return (
    <AppShell
      title="Mod & Plugin Manager"
      subtitle={`${mods.length} installed`}
      instanceContext={{
        daemonId,
        instanceId,
        name: instance?.config?.nickname || instanceId.slice(0, 10),
        status: st.presence,
        statusLabel: st.label
      }}
      actions={
        <Button variant="outline" size="sm" onClick={() => void loadLocal()}>
          <RefreshCw className="size-3.5" />
          Refresh
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <Tabs
          activeKey={tab}
          onChange={setTab}
          items={[
            { key: "local", label: "Installed", badge: mods.length },
            { key: "search", label: "Browse & Install" }
          ]}
        />

        {tab === "local" ? (
          loading ? (
            <div className="flex justify-center py-16">
              <Spinner />
            </div>
          ) : mods.length === 0 ? (
            <EmptyState
              title="No mods or plugins detected"
              description="Install mods from the Browse tab or upload .jar files via File Manager."
            />
          ) : (
            <DataTable>
              <TableHead>
                <TableRow>
                  <Th>Name</Th>
                  <Th>Type</Th>
                  <Th>Enabled</Th>
                  <Th className="text-right">Delete</Th>
                </TableRow>
              </TableHead>
              <tbody>
                {mods.map((m) => (
                  <TableRow key={m.file}>
                    <Td>
                      <div className="font-semibold text-ink">{m.name || m.file}</div>
                      <div className="text-[11.5px] font-mono text-text-muted">{m.file}</div>
                    </Td>
                    <Td>
                      <Badge variant="outline">{m.type || "mod"}</Badge>
                    </Td>
                    <Td>
                      <Switch
                        checked={Boolean(m.enabled)}
                        onChange={() => handleToggle(m.file)}
                      />
                    </Td>
                    <Td className="text-right">
                      <IconButton
                        aria-label="Delete mod"
                        size="sm"
                        className="text-danger hover:bg-danger/10"
                        onClick={() => handleDelete(m.file)}
                      >
                        <Trash2 className="size-3.5" />
                      </IconButton>
                    </Td>
                  </TableRow>
                ))}
              </tbody>
            </DataTable>
          )
        ) : (
          <div className="flex flex-col gap-3">
            <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[200px] max-w-[380px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-text-muted" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search mods or plugins..."
                  className="pl-9"
                />
              </div>
              <Select
                className="w-auto min-w-[140px]"
                value={source}
                onChange={(e) => setSource(e.target.value)}
              >
                <option value="modrinth">Modrinth</option>
                <option value="curseforge">CurseForge</option>
                <option value="spigot">SpigotMC</option>
              </Select>
              <Button type="submit" variant="primary" loading={searching}>
                Search
              </Button>
            </form>

            {results.length === 0 ? (
              <EmptyState title="Search for mods" description="Enter a keyword to search Modrinth, CurseForge, or SpigotMC." />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {results.map((mod) => (
                  <div
                    key={mod.id || mod.slug}
                    className="flex items-start justify-between gap-3 rounded-card border border-hairline-soft bg-canvas-soft ac-glass p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-ink truncate">
                        {mod.title || mod.name}
                      </div>
                      <p className="mt-1 text-[12.5px] text-text-muted line-clamp-2">
                        {mod.description}
                      </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => handleQuickDownload(mod)}>
                      <Download className="size-3.5" />
                      Install
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function InstanceModsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh w-screen items-center justify-center bg-canvas">
          <Spinner />
        </div>
      }
    >
      <ModsWorkspace />
    </Suspense>
  );
}
