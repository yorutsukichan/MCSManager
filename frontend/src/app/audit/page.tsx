"use client";

import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  Input,
  Spinner,
  TableHead,
  TableRow,
  Td,
  Th
} from "@/components/ui";
import { overviewApi } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { OperationLogItem } from "@/types";

export default function AuditPage() {
  const { t } = useI18n();
  const [logs, setLogs] = useState<OperationLogItem[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await overviewApi.operationLogs(200);
      setLogs(Array.isArray(res) ? res : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = logs.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      String(item.type || "").toLowerCase().includes(q) ||
      String(item.operator_name || "").toLowerCase().includes(q) ||
      String(item.instance_name || "").toLowerCase().includes(q) ||
      String(item.operator_ip || "").toLowerCase().includes(q)
    );
  });

  return (
    <AppShell
      title={t("TXT_CODE_ea1600d2") || "Audit Logs"}
      subtitle={`${filtered.length} entries`}
      actions={
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCw className="size-3.5" />
          Refresh
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="relative max-w-[360px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-text-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by action, user, instance or IP..."
            className="pl-9"
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState title="No audit logs found" description="Try adjusting your filter." />
        ) : (
          <DataTable>
            <TableHead>
              <TableRow>
                <Th>Time</Th>
                <Th>Action</Th>
                <Th>Operator</Th>
                <Th>IP</Th>
                <Th>Target</Th>
              </TableRow>
            </TableHead>
            <tbody>
              {filtered.map((item, idx) => (
                <TableRow key={idx}>
                  <Td className="font-mono text-[12px] text-text-muted whitespace-nowrap">
                    {item.time}
                  </Td>
                  <Td>
                    <Badge>{item.type}</Badge>
                  </Td>
                  <Td className="font-semibold">{item.operator_name || "System"}</Td>
                  <Td className="font-mono text-[12px] text-text-muted">
                    {item.operator_ip || "—"}
                  </Td>
                  <Td className="text-[12.5px] text-ink-soft">
                    {item.instance_name || item.target_user_name || item.instance_id || "—"}
                  </Td>
                </TableRow>
              ))}
            </tbody>
          </DataTable>
        )}
      </div>
    </AppShell>
  );
}
