"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Terminal, FolderOpen } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import {
  Button,
  Card,
  DataTable,
  EmptyState,
  IconButton,
  Presence,
  TableHead,
  TableRow,
  Td,
  Th
} from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { getInstancePresence } from "@/lib/instanceStatus";
import { instanceRoute } from "@/lib/routes";
import { INSTANCE_STATUS } from "@/types";

export default function MyInstancesPage() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();

  useEffect(() => {
    void refreshUser(true);
  }, [refreshUser]);

  const list = user?.instances || [];
  const running = list.filter((i) => i.status === INSTANCE_STATUS.RUNNING).length;
  const stopped = list.filter((i) => i.status === INSTANCE_STATUS.STOPPED).length;

  return (
    <AppShell
      title="My Instances"
      subtitle={`${list.length} assigned`}
      actions={
        <Button variant="outline" size="sm" onClick={() => void refreshUser(true)}>
          <RefreshCw className="size-3.5" />
          Refresh
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <div className="text-[12px] text-text-muted">Assigned</div>
            <div className="mt-1 text-[24px] font-[652] font-mono text-ink">{list.length}</div>
          </Card>
          <Card>
            <div className="text-[12px] text-text-muted">Running</div>
            <div className="mt-1 text-[24px] font-[652] font-mono text-ink">{running}</div>
          </Card>
          <Card>
            <div className="text-[12px] text-text-muted">Stopped</div>
            <div className="mt-1 text-[24px] font-[652] font-mono text-ink">{stopped}</div>
          </Card>
        </div>

        {list.length === 0 ? (
          <EmptyState
            title="No assigned instances"
            description="Ask an administrator to assign game server instances to your account."
          />
        ) : (
          <DataTable>
            <TableHead>
              <TableRow>
                <Th>Instance</Th>
                <Th>Status</Th>
                <Th>Node</Th>
                <Th className="text-right">Actions</Th>
              </TableRow>
            </TableHead>
            <tbody>
              {list.map((inst) => {
                const st = getInstancePresence(inst.status);
                return (
                  <TableRow
                    key={`${inst.daemonId}:${inst.instanceUuid}`}
                    onClick={() =>
                      router.push(instanceRoute("console", inst.daemonId, inst.instanceUuid))
                    }
                  >
                    <Td>
                      <div className="font-semibold text-ink">
                        {inst.nickname || inst.instanceUuid}
                      </div>
                      <div className="text-[11.5px] font-mono text-text-muted">
                        {inst.instanceUuid.slice(0, 12)}
                      </div>
                    </Td>
                    <Td>
                      <Presence status={st.presence} label={st.label} />
                    </Td>
                    <Td className="font-mono text-[12px] text-text-muted">
                      {inst.hostIp ? `${inst.hostIp}:${inst.hostPort}` : inst.daemonId.slice(0, 8)}
                    </Td>
                    <Td className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <IconButton
                          aria-label="Console"
                          size="sm"
                          onClick={() =>
                            router.push(instanceRoute("console", inst.daemonId, inst.instanceUuid))
                          }
                        >
                          <Terminal className="size-3.5" />
                        </IconButton>
                        <IconButton
                          aria-label="Files"
                          size="sm"
                          onClick={() =>
                            router.push(instanceRoute("files", inst.daemonId, inst.instanceUuid))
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
      </div>
    </AppShell>
  );
}
