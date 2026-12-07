"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Trash2, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  Select,
  Spinner,
  TableHead,
  TableRow,
  Td,
  Th
} from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { instanceApi } from "@/lib/api";
import { getInstancePresence } from "@/lib/instanceStatus";
import type { InstanceDetail, ScheduleTask } from "@/types";

function SchedulesWorkspace() {
  const params = useSearchParams();
  const daemonId = params.get("daemonId") || "";
  const instanceId = params.get("instanceId") || "";
  const { confirm, toast } = useDialog();

  const [instance, setInstance] = useState<InstanceDetail | null>(null);
  const [tasks, setTasks] = useState<ScheduleTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    type: 2, // 1=interval(s), 2=cron, 3=once
    time: "0 0 4 * * *",
    count: -1,
    action: "command",
    payload: "say Scheduled backup"
  });

  const load = useCallback(async () => {
    if (!daemonId || !instanceId) return;
    setLoading(true);
    try {
      const [info, list] = await Promise.all([
        instanceApi.info(daemonId, instanceId),
        instanceApi.schedules(daemonId, instanceId)
      ]);
      setInstance(info);
      setTasks(Array.isArray(list) ? list : []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [daemonId, instanceId, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      await instanceApi.createSchedule(daemonId, instanceId, form);
      toast.success("Schedule created");
      setCreateOpen(false);
      void load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (taskName: string) => {
    const ok = await confirm({
      title: `Delete schedule "${taskName}"?`,
      confirmText: "Delete",
      danger: true
    });
    if (!ok) return;
    try {
      await instanceApi.deleteSchedule(daemonId, instanceId, taskName);
      toast.success("Schedule deleted");
      void load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const st = getInstancePresence(instance?.status);

  return (
    <AppShell
      title="Scheduled Tasks"
      subtitle={`${tasks.length} tasks`}
      instanceContext={{
        daemonId,
        instanceId,
        name: instance?.config?.nickname || instanceId.slice(0, 10),
        status: st.presence,
        statusLabel: st.label
      }}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" />
            New Schedule
          </Button>
        </>
      }
    >
      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No scheduled tasks"
          description="Automate restarts, backups, or server commands on a schedule."
          action={
            <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="size-3.5" />
              New Schedule
            </Button>
          }
        />
      ) : (
        <DataTable>
          <TableHead>
            <TableRow>
              <Th>Name</Th>
              <Th>Action</Th>
              <Th>Payload</Th>
              <Th>Trigger</Th>
              <Th>Remaining</Th>
              <Th className="text-right">Delete</Th>
            </TableRow>
          </TableHead>
          <tbody>
            {tasks.map((task) => (
              <TableRow key={task.name}>
                <Td className="font-semibold">{task.name}</Td>
                <Td>
                  <Badge>{task.action}</Badge>
                </Td>
                <Td className="font-mono text-[12px] text-text-muted">{task.payload || "—"}</Td>
                <Td className="font-mono text-[12px]">{task.time}</Td>
                <Td className="font-mono text-[12px]">
                  {task.count < 0 ? "∞" : task.count}
                </Td>
                <Td className="text-right">
                  <IconButton
                    aria-label="Delete schedule"
                    size="sm"
                    className="text-danger hover:bg-danger/10"
                    onClick={() => handleDelete(task.name)}
                  >
                    <Trash2 className="size-3.5" />
                  </IconButton>
                </Td>
              </TableRow>
            ))}
          </tbody>
        </DataTable>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Schedule" size="md">
        <form onSubmit={handleCreate} className="flex flex-col gap-3">
          <Field label="Task Name">
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Daily Restart"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Action">
              <Select
                value={form.action}
                onChange={(e) => setForm({ ...form, action: e.target.value })}
              >
                <option value="command">Send Command</option>
                <option value="start">Start Instance</option>
                <option value="stop">Stop Instance</option>
                <option value="restart">Restart Instance</option>
                <option value="kill">Kill Instance</option>
              </Select>
            </Field>
            <Field label="Trigger Type">
              <Select
                value={String(form.type)}
                onChange={(e) => setForm({ ...form, type: Number(e.target.value) })}
              >
                <option value="2">Cron Expression</option>
                <option value="1">Interval (seconds)</option>
              </Select>
            </Field>
          </div>
          <Field
            label={form.type === 2 ? "Cron Expression (sec min hour dom mon dow)" : "Interval (seconds)"}
          >
            <Input
              mono
              value={form.time}
              onChange={(e) => setForm({ ...form, time: e.target.value })}
            />
          </Field>
          {form.action === "command" && (
            <Field label="Command Payload">
              <Input
                mono
                value={form.payload}
                onChange={(e) => setForm({ ...form, payload: e.target.value })}
              />
            </Field>
          )}
          <Field label="Run Count (-1 for unlimited)">
            <Input
              type="number"
              value={form.count}
              onChange={(e) => setForm({ ...form, count: Number(e.target.value) })}
            />
          </Field>
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Create
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}

export default function InstanceSchedulesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh w-screen items-center justify-center bg-canvas">
          <Spinner />
        </div>
      }
    >
      <SchedulesWorkspace />
    </Suspense>
  );
}
