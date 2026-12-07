"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, RefreshCw, Plug, Trash2, Pencil, Container } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  Presence,
  Spinner
} from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { nodeApi, overviewApi } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { ROUTES } from "@/lib/routes";
import type { NodeStatus } from "@/types";

export default function NodesPage() {
  const { t } = useI18n();
  const { confirm, toast } = useDialog();

  const [nodes, setNodes] = useState<NodeStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUuid, setEditingUuid] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    ip: "",
    port: "24444",
    apiKey: "",
    remarks: "",
    prefix: ""
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const ov = await overviewApi.info().catch(() => null);
      if (ov && Array.isArray(ov.remote)) {
        setNodes(ov.remote);
      } else {
        const list = await nodeApi.list();
        setNodes(Array.isArray(list) ? list : []);
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const openAdd = () => {
    setEditingUuid(null);
    setForm({ ip: "", port: "24444", apiKey: "", remarks: "", prefix: "" });
    setModalOpen(true);
  };

  const openEdit = (node: NodeStatus) => {
    setEditingUuid(node.uuid);
    setForm({
      ip: node.ip,
      port: String(node.port),
      apiKey: "",
      remarks: node.remarks || "",
      prefix: node.prefix || ""
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ip.trim()) return;
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        ip: form.ip.trim(),
        port: Number(form.port) || 24444,
        remarks: form.remarks.trim(),
        prefix: form.prefix.trim()
      };
      if (form.apiKey.trim()) payload.apiKey = form.apiKey.trim();

      if (editingUuid) {
        await nodeApi.edit(editingUuid, payload);
        toast.success("Node updated");
      } else {
        await nodeApi.add(payload);
        toast.success("Node added");
      }
      setModalOpen(false);
      void load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConnect = async (uuid: string) => {
    try {
      await nodeApi.connect(uuid);
      toast.success("Reconnection triggered");
      setTimeout(() => void load(), 800);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (node: NodeStatus) => {
    const ok = await confirm({
      title: `Remove node "${node.remarks || node.ip}"?`,
      description: "The panel will disconnect from this daemon node.",
      confirmText: "Remove",
      danger: true
    });
    if (!ok) return;
    try {
      await nodeApi.remove(node.uuid);
      toast.success("Node removed");
      void load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <AppShell
      title={t("TXT_CODE_e076d90b") || "Daemon Nodes"}
      subtitle={`${nodes.filter((n) => n.available).length} / ${nodes.length} online`}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={openAdd}>
            <Plus className="size-3.5" />
            Add Node
          </Button>
        </>
      }
    >
      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : nodes.length === 0 ? (
        <EmptyState
          title="No daemon nodes"
          description="Connect a daemon node to manage game server instances."
          action={
            <Button variant="primary" size="sm" onClick={openAdd}>
              <Plus className="size-3.5" />
              Add Node
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {nodes.map((node) => (
            <Card key={node.uuid} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[15px] font-[652] text-ink truncate">
                    {node.remarks || node.ip}
                  </div>
                  <div className="text-[12px] font-mono text-text-muted truncate">
                    {node.ip}:{node.port}
                    {node.prefix ? node.prefix : ""}
                  </div>
                </div>
                <Presence
                  status={node.available ? "online" : "offline"}
                  label={node.available ? "Online" : "Offline"}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-card bg-field p-2">
                  <div className="text-[11px] text-text-muted">Instances</div>
                  <div className="mt-0.5 text-[14px] font-semibold font-mono text-ink">
                    {node.instance?.running ?? 0}/{node.instance?.total ?? 0}
                  </div>
                </div>
                <div className="rounded-card bg-field p-2">
                  <div className="text-[11px] text-text-muted">CPU</div>
                  <div className="mt-0.5 text-[14px] font-semibold font-mono text-ink">
                    {node.system ? `${Math.round((node.system.cpuUsage || 0) * 100)}%` : "—"}
                  </div>
                </div>
                <div className="rounded-card bg-field p-2">
                  <div className="text-[11px] text-text-muted">Memory</div>
                  <div className="mt-0.5 text-[14px] font-semibold font-mono text-ink">
                    {node.system ? `${Math.round((node.system.memUsage || 0) * 100)}%` : "—"}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-hairline-soft">
                <Badge variant="outline">
                  {node.version ? `v${node.version}` : node.system?.platform || "daemon"}
                </Badge>
                <div className="flex items-center gap-1">
                  <Link href={`${ROUTES.NODES_IMAGES}?daemonId=${encodeURIComponent(node.uuid)}`}>
                    <IconButton aria-label="Docker images" size="sm">
                      <Container className="size-3.5" />
                    </IconButton>
                  </Link>
                  <IconButton
                    aria-label="Reconnect"
                    size="sm"
                    onClick={() => handleConnect(node.uuid)}
                  >
                    <Plug className="size-3.5" />
                  </IconButton>
                  <IconButton aria-label="Edit node" size="sm" onClick={() => openEdit(node)}>
                    <Pencil className="size-3.5" />
                  </IconButton>
                  <IconButton
                    aria-label="Delete node"
                    size="sm"
                    className="text-danger hover:bg-danger/10"
                    onClick={() => handleDelete(node)}
                  >
                    <Trash2 className="size-3.5" />
                  </IconButton>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUuid ? "Edit Daemon Node" : "Add Daemon Node"}
        size="md"
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <Field label="Remarks / Name">
            <Input
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              placeholder="Primary Game Node"
            />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Host / IP" className="col-span-2">
              <Input
                required
                mono
                value={form.ip}
                onChange={(e) => setForm({ ...form, ip: e.target.value })}
                placeholder="127.0.0.1"
              />
            </Field>
            <Field label="Port">
              <Input
                required
                mono
                value={form.port}
                onChange={(e) => setForm({ ...form, port: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Daemon API Key" hint={editingUuid ? "Leave blank to keep existing key" : undefined}>
            <Input
              mono
              type="password"
              required={!editingUuid}
              value={form.apiKey}
              onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
              placeholder="Daemon secret key"
            />
          </Field>
          <Field label="URL Prefix (optional)">
            <Input
              mono
              value={form.prefix}
              onChange={(e) => setForm({ ...form, prefix: e.target.value })}
              placeholder="/daemon"
            />
          </Field>
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editingUuid ? "Save" : "Connect Node"}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
