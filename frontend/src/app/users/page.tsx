"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Search, Trash2, Server, Pencil } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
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
import { instanceApi, userApi } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { ROLE, type InstanceDetail, type LoginUserInfo } from "@/types";

export default function UsersPage() {
  const { t } = useI18n();
  const { confirm, toast } = useDialog();

  const [users, setUsers] = useState<LoginUserInfo[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Create / Edit user modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<LoginUserInfo | null>(null);
  const [savingUser, setSavingUser] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", permission: ROLE.USER });

  // Assign instances modal
  const [assignUser, setAssignUser] = useState<LoginUserInfo | null>(null);
  const [allInstances, setAllInstances] = useState<Array<InstanceDetail & { daemonId: string }>>([]);
  const [assignedKeys, setAssignedKeys] = useState<string[]>([]);
  const [savingAssign, setSavingAssign] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userApi.search({
        userName: search.trim() || undefined,
        page: 1,
        page_size: 100
      });
      setUsers(res.data || []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditingUser(null);
    setForm({ username: "", password: "", permission: ROLE.USER });
    setUserModalOpen(true);
  };

  const openEdit = (u: LoginUserInfo) => {
    setEditingUser(u);
    setForm({ username: u.userName, password: "", permission: u.permission });
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingUser(true);
    try {
      if (editingUser) {
        const cfg: Record<string, any> = {
          userName: form.username.trim(),
          permission: form.permission
        };
        if (form.password) cfg.passWord = form.password;
        await userApi.update({ uuid: editingUser.uuid, config: cfg });
        toast.success("User updated");
      } else {
        await userApi.create({
          username: form.username.trim(),
          password: form.password,
          permission: form.permission
        });
        toast.success("User created");
      }
      setUserModalOpen(false);
      void load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSavingUser(false);
    }
  };

  const handleDelete = async (u: LoginUserInfo) => {
    const ok = await confirm({
      title: `Delete user "${u.userName}"?`,
      confirmText: "Delete",
      danger: true
    });
    if (!ok) return;
    try {
      await userApi.remove([u.uuid]);
      toast.success("User deleted");
      void load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const openAssign = async (u: LoginUserInfo) => {
    setAssignUser(u);
    setAssignedKeys((u.instances || []).map((i) => `${i.daemonId}:${i.instanceUuid}`));
    try {
      const res = await instanceApi.listGlobal({ page: 1, page_size: 200 });
      setAllInstances(res.data || []);
    } catch {
      setAllInstances([]);
    }
  };

  const handleSaveAssign = async () => {
    if (!assignUser) return;
    setSavingAssign(true);
    try {
      const instances = assignedKeys.map((k) => {
        const [daemonId, instanceUuid] = k.split(":");
        return { daemonId, instanceUuid };
      });
      await userApi.update({ uuid: assignUser.uuid, config: { instances } });
      toast.success("Assigned instances updated");
      setAssignUser(null);
      void load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSavingAssign(false);
    }
  };

  return (
    <AppShell
      title={t("TXT_CODE_1deaa2dd") || "Users"}
      subtitle={`${users.length} accounts`}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="size-3.5" />
            Create User
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="relative max-w-[320px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-text-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search username..."
            className="pl-9"
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : users.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <DataTable>
            <TableHead>
              <TableRow>
                <Th>User</Th>
                <Th>Role</Th>
                <Th>Instances</Th>
                <Th>2FA</Th>
                <Th>Last Login</Th>
                <Th className="text-right">Actions</Th>
              </TableRow>
            </TableHead>
            <tbody>
              {users.map((u) => (
                <TableRow key={u.uuid}>
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <Avatar name={u.userName} size={30} />
                      <div className="min-w-0">
                        <div className="font-semibold text-ink">{u.userName}</div>
                        <div className="text-[11.5px] font-mono text-text-muted">
                          {u.uuid.slice(0, 12)}
                        </div>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <Badge variant={u.permission >= ROLE.ADMIN ? "default" : "outline"}>
                      {u.permission >= ROLE.ADMIN ? "Administrator" : "User"}
                    </Badge>
                  </Td>
                  <Td className="font-mono">{u.instances?.length ?? 0}</Td>
                  <Td>
                    <Badge variant="outline">{u.open2FA ? "Enabled" : "Off"}</Badge>
                  </Td>
                  <Td className="text-[12px] font-mono text-text-muted">{u.loginTime || "—"}</Td>
                  <Td className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <IconButton
                        aria-label="Assign instances"
                        size="sm"
                        onClick={() => openAssign(u)}
                      >
                        <Server className="size-3.5" />
                      </IconButton>
                      <IconButton aria-label="Edit user" size="sm" onClick={() => openEdit(u)}>
                        <Pencil className="size-3.5" />
                      </IconButton>
                      <IconButton
                        aria-label="Delete user"
                        size="sm"
                        className="text-danger hover:bg-danger/10"
                        onClick={() => handleDelete(u)}
                      >
                        <Trash2 className="size-3.5" />
                      </IconButton>
                    </div>
                  </Td>
                </TableRow>
              ))}
            </tbody>
          </DataTable>
        )}
      </div>

      {/* Create / Edit User Modal */}
      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={editingUser ? `Edit ${editingUser.userName}` : "Create User"}
        size="sm"
      >
        <form onSubmit={handleSaveUser} className="flex flex-col gap-3">
          <Field label="Username">
            <Input
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
          </Field>
          <Field
            label="Password"
            hint={editingUser ? "Leave blank to keep unchanged" : "Min. 6 characters"}
          >
            <Input
              type="password"
              required={!editingUser}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </Field>
          <Field label="Role">
            <Select
              value={String(form.permission)}
              onChange={(e) => setForm({ ...form, permission: Number(e.target.value) })}
            >
              <option value={String(ROLE.USER)}>Regular User</option>
              <option value={String(ROLE.ADMIN)}>Administrator</option>
            </Select>
          </Field>
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setUserModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={savingUser}>
              Save
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assign Instances Modal */}
      <Modal
        open={assignUser !== null}
        onClose={() => setAssignUser(null)}
        title={`Assign Instances · ${assignUser?.userName || ""}`}
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAssignUser(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" loading={savingAssign} onClick={handleSaveAssign}>
              Save Assignment
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-1.5">
          {allInstances.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-text-muted">No instances available.</p>
          ) : (
            allInstances.map((inst) => {
              const key = `${inst.daemonId}:${inst.instanceUuid}`;
              const checked = assignedKeys.includes(key);
              return (
                <label
                  key={key}
                  className="flex items-center justify-between gap-3 rounded-card px-3 py-2 hover:bg-ink/5 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Checkbox
                      checked={checked}
                      onChange={() =>
                        setAssignedKeys((prev) =>
                          prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
                        )
                      }
                    />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-ink truncate">
                        {inst.config?.nickname || inst.instanceUuid}
                      </div>
                      <div className="text-[11.5px] font-mono text-text-muted">
                        {inst.instanceUuid.slice(0, 12)}
                      </div>
                    </div>
                  </div>
                </label>
              );
            })
          )}
        </div>
      </Modal>
    </AppShell>
  );
}
