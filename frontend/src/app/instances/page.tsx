"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Play,
  Square,
  RotateCw,
  Skull,
  Trash2,
  Plus,
  RefreshCw,
  Search,
  Terminal,
  FolderOpen
} from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import {
  Badge,
  Button,
  Checkbox,
  DataTable,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  Presence,
  Select,
  Spinner,
  TableHead,
  TableRow,
  Tabs,
  Td,
  Th
} from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { instanceApi, nodeApi } from "@/lib/api";
import { getInstancePresence } from "@/lib/instanceStatus";
import { useI18n } from "@/lib/i18n";
import { instanceRoute } from "@/lib/routes";
import type { InstanceDetail, NodeStatus } from "@/types";

type ListedInstance = InstanceDetail & { daemonId: string };

export default function InstancesPage() {
  const router = useRouter();
  const { t } = useI18n();
  const { confirm, toast } = useDialog();

  const [nodes, setNodes] = useState<NodeStatus[]>([]);
  const [selectedNode, setSelectedNode] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [maxPage, setMaxPage] = useState(1);
  const [instances, setInstances] = useState<ListedInstance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  // Create instance modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createTab, setCreateTab] = useState("custom");
  const [creating, setCreating] = useState(false);
  const [marketPackages, setMarketPackages] = useState<any[]>([]);
  const [form, setForm] = useState({
    daemonId: "",
    nickname: "",
    startCommand: "",
    stopCommand: "^c",
    cwd: "",
    processType: "general" as "general" | "docker",
    dockerImage: "",
    type: "universal"
  });

  const loadNodes = useCallback(async () => {
    try {
      const list = await nodeApi.list();
      setNodes(Array.isArray(list) ? list : []);
      if (list.length > 0) {
        setForm((prev) => (prev.daemonId ? prev : { ...prev, daemonId: list[0].uuid }));
      }
    } catch {
      setNodes([]);
    }
  }, []);

  const loadInstances = useCallback(async () => {
    setLoading(true);
    try {
      if (selectedNode === "all") {
        const res = await instanceApi.listGlobal({
          page,
          page_size: 20,
          instance_name: search.trim() || undefined,
          status: statusFilter || undefined
        });
        setInstances(res.data || []);
        setMaxPage(res.maxPage || 1);
      } else {
        const res = await instanceApi.listByNode({
          daemonId: selectedNode,
          page,
          page_size: 20,
          instance_name: search.trim() || undefined,
          status: statusFilter || undefined
        });
        setInstances((res.data || []).map((item) => ({ ...item, daemonId: selectedNode })));
        setMaxPage(res.maxPage || 1);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load instances");
    } finally {
      setLoading(false);
    }
  }, [page, search, selectedNode, statusFilter, toast]);

  useEffect(() => {
    void loadNodes();
  }, [loadNodes]);

  useEffect(() => {
    void loadInstances();
  }, [loadInstances]);

  const openCreateModal = async () => {
    setCreateOpen(true);
    if (marketPackages.length === 0) {
      instanceApi
        .quickInstallList()
        .then((res) => setMarketPackages(res?.packages || []))
        .catch(() => {});
    }
  };

  const makeKey = (item: ListedInstance) => `${item.daemonId}:${item.instanceUuid}`;

  const toggleSelect = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleSelectAll = () => {
    if (selectedKeys.length === instances.length) {
      setSelectedKeys([]);
    } else {
      setSelectedKeys(instances.map(makeKey));
    }
  };

  const runBatch = async (action: "multi_open" | "multi_stop" | "multi_restart" | "multi_kill") => {
    if (selectedKeys.length === 0) return;
    const targets = selectedKeys.map((k) => {
      const [daemonId, instanceUuid] = k.split(":");
      return { daemonId, instanceUuid };
    });
    try {
      await instanceApi.batchAction(action, targets);
      toast.success("Batch command sent");
      setTimeout(() => void loadInstances(), 600);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const runBatchDelete = async () => {
    if (selectedKeys.length === 0) return;
    const ok = await confirm({
      title: `Delete ${selectedKeys.length} instance(s)?`,
      description: "Instance configuration will be removed from the daemon.",
      confirmText: "Delete",
      danger: true
    });
    if (!ok) return;
    const grouped = new Map<string, string[]>();
    for (const key of selectedKeys) {
      const [daemonId, instanceUuid] = key.split(":");
      grouped.set(daemonId, [...(grouped.get(daemonId) || []), instanceUuid]);
    }
    try {
      for (const [daemonId, uuids] of grouped.entries()) {
        await instanceApi.batchDelete(daemonId, uuids, false);
      }
      setSelectedKeys([]);
      toast.success("Deleted selected instances");
      void loadInstances();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.daemonId || !form.nickname.trim()) {
      toast.error("Node and instance name are required");
      return;
    }
    setCreating(true);
    try {
      const res = await instanceApi.create(form.daemonId, {
        nickname: form.nickname.trim(),
        startCommand: form.startCommand,
        stopCommand: form.stopCommand || "^c",
        cwd: form.cwd,
        ie: "utf8",
        oe: "utf8",
        type: form.type,
        processType: form.processType,
        docker:
          form.processType === "docker"
            ? { image: form.dockerImage, ports: [], extraVolumes: [], env: [] }
            : undefined
      });
      setCreateOpen(false);
      toast.success("Instance created");
      if (res?.instanceUuid) {
        router.push(instanceRoute("console", form.daemonId, res.instanceUuid));
      } else {
        void loadInstances();
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleQuickInstall = async (pkg: any) => {
    if (!form.daemonId) {
      toast.error("Please select a target daemon node first");
      return;
    }
    setCreating(true);
    try {
      const res = await instanceApi.create(form.daemonId, {
        nickname: pkg.title || "New Server",
        startCommand: pkg.setupInfo?.startCommand || "",
        stopCommand: pkg.setupInfo?.stopCommand || "^c",
        ie: pkg.setupInfo?.ie || "utf8",
        oe: pkg.setupInfo?.oe || "utf8",
        type: pkg.setupInfo?.type || "universal",
        processType: pkg.setupInfo?.processType || "general",
        docker: pkg.setupInfo?.docker,
        targetLink: pkg.targetLink
      });
      setCreateOpen(false);
      toast.success("Template deployment started");
      if (res?.instanceUuid) {
        router.push(instanceRoute("console", form.daemonId, res.instanceUuid));
      } else {
        void loadInstances();
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  const nodeNameMap = new Map(nodes.map((n) => [n.uuid, n.remarks || `${n.ip}:${n.port}`]));

  return (
    <AppShell
      title={t("TXT_CODE_e21473bc") || "Instances"}
      subtitle={`${instances.length} shown`}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => void loadInstances()}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={openCreateModal}>
            <Plus className="size-3.5" />
            Create Instance
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-[320px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-text-muted" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search instances..."
              className="pl-9"
            />
          </div>

          <Select
            className="w-auto min-w-[160px]"
            value={selectedNode}
            onChange={(e) => {
              setSelectedNode(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Nodes</option>
            {nodes.map((n) => (
              <option key={n.uuid} value={n.uuid}>
                {n.remarks || `${n.ip}:${n.port}`} {n.available ? "" : "(Offline)"}
              </option>
            ))}
          </Select>

          <Select
            className="w-auto min-w-[140px]"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Status</option>
            <option value="3">Running</option>
            <option value="0">Stopped</option>
            <option value="2">Starting</option>
            <option value="1">Stopping</option>
          </Select>

          {selectedKeys.length > 0 && (
            <div className="ml-auto flex items-center gap-1.5 rounded-card border border-hairline bg-canvas-soft ac-glass px-2 py-1">
              <span className="px-1.5 text-[12px] font-semibold text-ink">
                {selectedKeys.length} selected
              </span>
              <IconButton aria-label="Start selected" size="sm" onClick={() => runBatch("multi_open")}>
                <Play className="size-3.5" />
              </IconButton>
              <IconButton aria-label="Stop selected" size="sm" onClick={() => runBatch("multi_stop")}>
                <Square className="size-3.5" />
              </IconButton>
              <IconButton aria-label="Restart selected" size="sm" onClick={() => runBatch("multi_restart")}>
                <RotateCw className="size-3.5" />
              </IconButton>
              <IconButton aria-label="Kill selected" size="sm" onClick={() => runBatch("multi_kill")}>
                <Skull className="size-3.5" />
              </IconButton>
              <IconButton
                aria-label="Delete selected"
                size="sm"
                className="text-danger hover:bg-danger/10"
                onClick={runBatchDelete}
              >
                <Trash2 className="size-3.5" />
              </IconButton>
            </div>
          )}
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : instances.length === 0 ? (
          <EmptyState
            title="No instances found"
            description="Create a new game server instance or adjust your node/status filter."
            action={
              <Button variant="primary" size="sm" onClick={openCreateModal}>
                <Plus className="size-3.5" />
                Create Instance
              </Button>
            }
          />
        ) : (
          <DataTable>
            <TableHead>
              <TableRow>
                <Th className="w-10">
                  <Checkbox
                    checked={selectedKeys.length === instances.length && instances.length > 0}
                    onChange={toggleSelectAll}
                  />
                </Th>
                <Th>Instance</Th>
                <Th>Status</Th>
                <Th>Node</Th>
                <Th>Type</Th>
                <Th>Tags</Th>
                <Th className="text-right">Actions</Th>
              </TableRow>
            </TableHead>
            <tbody>
              {instances.map((item) => {
                const key = makeKey(item);
                const selected = selectedKeys.includes(key);
                const st = getInstancePresence(item.status);
                return (
                  <TableRow
                    key={key}
                    selected={selected}
                    onClick={() =>
                      router.push(instanceRoute("console", item.daemonId, item.instanceUuid))
                    }
                  >
                    <Td onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={selected} onChange={() => toggleSelect(key)} />
                    </Td>
                    <Td>
                      <div className="font-semibold text-ink">
                        {item.config?.nickname || item.instanceUuid}
                      </div>
                      <div className="text-[11.5px] font-mono text-text-muted">
                        {item.instanceUuid.slice(0, 12)}
                      </div>
                    </Td>
                    <Td>
                      <Presence status={st.presence} label={st.label} />
                    </Td>
                    <Td className="text-[12.5px] text-text-muted">
                      {nodeNameMap.get(item.daemonId) || item.daemonId.slice(0, 8)}
                    </Td>
                    <Td>
                      <Badge variant="outline">{item.config?.processType || "general"}</Badge>
                    </Td>
                    <Td>
                      <div className="flex items-center gap-1 flex-wrap">
                        {(item.config?.tag || []).slice(0, 3).map((tag) => (
                          <Badge key={tag}>{tag}</Badge>
                        ))}
                      </div>
                    </Td>
                    <Td className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <IconButton
                          aria-label="Open console"
                          size="sm"
                          onClick={() =>
                            router.push(instanceRoute("console", item.daemonId, item.instanceUuid))
                          }
                        >
                          <Terminal className="size-3.5" />
                        </IconButton>
                        <IconButton
                          aria-label="Open files"
                          size="sm"
                          onClick={() =>
                            router.push(instanceRoute("files", item.daemonId, item.instanceUuid))
                          }
                        >
                          <FolderOpen className="size-3.5" />
                        </IconButton>
                      </div>
                    </Td>
                  </TableRow>
                );
              })}
            </tbody>
          </DataTable>
        )}

        {/* Pagination */}
        {maxPage > 1 && (
          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="text-[12.5px] font-mono text-text-muted">
              {page} / {maxPage}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= maxPage}
              onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
            >
              Next
            </Button>
          </div>
        )}
      </div>

      {/* Create Instance Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Instance"
        size="lg"
      >
        <div className="flex flex-col gap-4">
          <Field label="Target Daemon Node">
            <Select
              value={form.daemonId}
              onChange={(e) => setForm((f) => ({ ...f, daemonId: e.target.value }))}
            >
              {nodes.map((n) => (
                <option key={n.uuid} value={n.uuid}>
                  {n.remarks || `${n.ip}:${n.port}`} {n.available ? "" : "(Offline)"}
                </option>
              ))}
            </Select>
          </Field>

          <Tabs
            activeKey={createTab}
            onChange={setCreateTab}
            items={[
              { key: "custom", label: "Custom Instance" },
              { key: "market", label: "Quickstart Templates", badge: marketPackages.length || undefined }
            ]}
          />

          {createTab === "custom" ? (
            <form onSubmit={handleCreateCustom} className="flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Instance Name">
                  <Input
                    required
                    value={form.nickname}
                    onChange={(e) => setForm((f) => ({ ...f, nickname: e.target.value }))}
                    placeholder="Minecraft Survival"
                  />
                </Field>
                <Field label="Process Mode">
                  <Select
                    value={form.processType}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, processType: e.target.value as "general" | "docker" }))
                    }
                  >
                    <option value="general">Host Process (general)</option>
                    <option value="docker">Docker Container</option>
                  </Select>
                </Field>
              </div>

              <Field label="Start Command">
                <Input
                  mono
                  value={form.startCommand}
                  onChange={(e) => setForm((f) => ({ ...f, startCommand: e.target.value }))}
                  placeholder="java -Xmx4G -jar server.jar nogui"
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Stop Command">
                  <Input
                    mono
                    value={form.stopCommand}
                    onChange={(e) => setForm((f) => ({ ...f, stopCommand: e.target.value }))}
                    placeholder="^c or stop"
                  />
                </Field>
                <Field label="Working Directory (optional)">
                  <Input
                    mono
                    value={form.cwd}
                    onChange={(e) => setForm((f) => ({ ...f, cwd: e.target.value }))}
                    placeholder="Auto-generated if blank"
                  />
                </Field>
              </div>

              {form.processType === "docker" && (
                <Field label="Docker Image">
                  <Input
                    mono
                    value={form.dockerImage}
                    onChange={(e) => setForm((f) => ({ ...f, dockerImage: e.target.value }))}
                    placeholder="eclipse-temurin:21-jre"
                  />
                </Field>
              )}

              <div className="mt-2 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={creating}>
                  Create Instance
                </Button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto">
              {marketPackages.length === 0 ? (
                <div className="col-span-2 py-8 text-center text-[13px] text-text-muted">
                  No quickstart templates available.
                </div>
              ) : (
                marketPackages.map((pkg, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col justify-between gap-2 rounded-card border border-hairline-soft bg-field p-3"
                  >
                    <div>
                      <div className="text-[13.5px] font-semibold text-ink">{pkg.title}</div>
                      {pkg.description && (
                        <p className="mt-1 text-[12px] text-text-muted line-clamp-2">
                          {pkg.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">{pkg.gameType || pkg.category || "App"}</Badge>
                      <Button
                        variant="primary"
                        size="sm"
                        loading={creating}
                        onClick={() => handleQuickInstall(pkg)}
                      >
                        Install
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </Modal>
    </AppShell>
  );
}
