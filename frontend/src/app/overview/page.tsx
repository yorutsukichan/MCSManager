"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { RefreshCw, ArrowUpRight } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DataTable,
  Presence,
  Spinner,
  TableHead,
  TableRow,
  Td,
  Th
} from "@/components/ui";
import { LineChart } from "@/components/charts/LineChart";
import { overviewApi } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { ROUTES } from "@/lib/routes";
import type { OperationLogItem, OverviewData } from "@/types";

function formatBytes(bytes = 0): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let idx = 0;
  let value = bytes;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx++;
  }
  return `${value.toFixed(1)} ${units[idx]}`;
}

export default function OverviewPage() {
  const { t } = useI18n();
  const [data, setData] = useState<OverviewData | null>(null);
  const [logs, setLogs] = useState<OperationLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [ov, recentLogs] = await Promise.all([
        overviewApi.info(),
        overviewApi.operationLogs(12).catch(() => [])
      ]);
      setData(ov);
      setLogs(Array.isArray(recentLogs) ? recentLogs : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 5000);
    return () => clearInterval(timer);
  }, [load]);

  const stats = useMemo(() => {
    if (!data) return null;
    const totalInstances = data.remote.reduce((s, n) => s + (n.instance?.total || 0), 0);
    const runningInstances = data.remote.reduce((s, n) => s + (n.instance?.running || 0), 0);
    const usedMem = data.system.totalmem - data.system.freemem;
    const memPct = data.system.totalmem
      ? Math.round((usedMem / data.system.totalmem) * 100)
      : 0;
    return {
      nodesOnline: data.remoteCount?.available ?? 0,
      nodesTotal: data.remoteCount?.total ?? data.remote.length,
      runningInstances,
      totalInstances,
      cpuPct: Math.round((data.system.cpu || 0) * 100),
      memPct,
      usedMem,
      totalMem: data.system.totalmem
    };
  }, [data]);

  const sysLabels = useMemo(
    () => (data?.chart.system || []).map((_, i) => `${i + 1}`),
    [data]
  );
  const reqLabels = useMemo(
    () => (data?.chart.request || []).map((_, i) => `${i + 1}`),
    [data]
  );

  return (
    <AppShell
      title={t("TXT_CODE_84fbe277") || "Overview"}
      subtitle={data ? `Panel v${data.version} · Node ${data.system.node}` : undefined}
      actions={
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCw className="size-3.5" />
          Refresh
        </Button>
      }
    >
      {loading || !data || !stats ? (
        <div className="flex items-center justify-center py-24">
          <Spinner className="size-6" />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* 4 KPI Blocks */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card>
              <div className="text-[12px] text-text-muted">Daemon Nodes</div>
              <div className="mt-1.5 text-[24px] font-[652] leading-none text-ink font-mono">
                {stats.nodesOnline}
                <span className="text-[14px] text-text-muted font-normal">/{stats.nodesTotal}</span>
              </div>
              <div className="mt-2">
                <Presence
                  status={stats.nodesOnline > 0 ? "online" : "offline"}
                  label={stats.nodesOnline === stats.nodesTotal ? "All online" : "Partial"}
                />
              </div>
            </Card>

            <Card>
              <div className="text-[12px] text-text-muted">Instances Running</div>
              <div className="mt-1.5 text-[24px] font-[652] leading-none text-ink font-mono">
                {stats.runningInstances}
                <span className="text-[14px] text-text-muted font-normal">
                  /{stats.totalInstances}
                </span>
              </div>
              <div className="mt-2 text-[12px] text-text-muted">Across connected nodes</div>
            </Card>

            <Card>
              <div className="text-[12px] text-text-muted">Panel Host CPU</div>
              <div className="mt-1.5 text-[24px] font-[652] leading-none text-ink font-mono">
                {stats.cpuPct}%
              </div>
              <div className="mt-2 text-[12px] text-text-muted truncate">
                {data.system.hostname} ({data.system.platform})
              </div>
            </Card>

            <Card>
              <div className="text-[12px] text-text-muted">Panel Host Memory</div>
              <div className="mt-1.5 text-[24px] font-[652] leading-none text-ink font-mono">
                {stats.memPct}%
              </div>
              <div className="mt-2 text-[12px] text-text-muted font-mono">
                {formatBytes(stats.usedMem)} / {formatBytes(stats.totalMem)}
              </div>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <Card>
              <CardHeader
                title="System CPU & Memory"
                description="Real-time panel host utilization"
              />
              <LineChart
                labels={sysLabels}
                yMax={100}
                unit="%"
                series={[
                  {
                    name: "CPU",
                    data: data.chart.system.map((p) => Number(p.cpu || 0)),
                    colorVar: "--chart-1"
                  },
                  {
                    name: "Memory",
                    data: data.chart.system.map((p) => Number(p.mem || 0)),
                    colorVar: "--chart-3"
                  }
                ]}
              />
            </Card>

            <Card>
              <CardHeader
                title="Requests & Active Instances"
                description="Recent API throughput and running instances"
              />
              <LineChart
                labels={reqLabels}
                series={[
                  {
                    name: "Requests",
                    data: data.chart.request.map((p) => Number(p.value || 0)),
                    colorVar: "--chart-2"
                  },
                  {
                    name: "Running",
                    data: data.chart.request.map((p) => Number(p.runningInstance || 0)),
                    colorVar: "--chart-5"
                  }
                ]}
              />
            </Card>
          </div>

          {/* Nodes + Operation Logs */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="lg:col-span-2 flex flex-col gap-2">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[14px] font-semibold text-ink">Daemon Nodes</h2>
                <Link
                  href={ROUTES.NODES}
                  className="inline-flex items-center gap-1 text-[12px] text-text-muted hover:text-ink"
                >
                  Manage <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
              <DataTable>
                <TableHead>
                  <TableRow>
                    <Th>Node</Th>
                    <Th>Status</Th>
                    <Th>Instances</Th>
                    <Th>CPU</Th>
                    <Th>Memory</Th>
                  </TableRow>
                </TableHead>
                <tbody>
                  {data.remote.map((node) => (
                    <TableRow key={node.uuid}>
                      <Td>
                        <div className="font-semibold text-ink">{node.remarks || node.ip}</div>
                        <div className="text-[11.5px] font-mono text-text-muted">
                          {node.ip}:{node.port}
                        </div>
                      </Td>
                      <Td>
                        <Presence
                          status={node.available ? "online" : "offline"}
                          label={node.available ? "Online" : "Offline"}
                        />
                      </Td>
                      <Td className="font-mono">
                        {node.instance?.running ?? 0}/{node.instance?.total ?? 0}
                      </Td>
                      <Td className="font-mono">
                        {node.system ? `${Math.round((node.system.cpuUsage || 0) * 100)}%` : "—"}
                      </Td>
                      <Td className="font-mono">
                        {node.system ? `${Math.round((node.system.memUsage || 0) * 100)}%` : "—"}
                      </Td>
                    </TableRow>
                  ))}
                </tbody>
              </DataTable>
            </div>

            <Card className="flex flex-col">
              <CardHeader
                title="Recent Activity"
                actions={
                  <Link
                    href={ROUTES.AUDIT}
                    className="inline-flex items-center gap-1 text-[12px] text-text-muted hover:text-ink"
                  >
                    All <ArrowUpRight className="size-3.5" />
                  </Link>
                }
              />
              <div className="flex flex-col divide-y divide-hairline-soft">
                {logs.length === 0 ? (
                  <p className="py-6 text-center text-[12.5px] text-text-muted">No recent logs</p>
                ) : (
                  logs.map((log, i) => (
                    <div key={i} className="py-2 flex items-start justify-between gap-2 text-[12.5px]">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge>{log.type}</Badge>
                          {log.operator_name && (
                            <span className="font-semibold text-ink">{log.operator_name}</span>
                          )}
                        </div>
                        {log.instance_name && (
                          <div className="mt-0.5 text-[12px] text-text-muted truncate">
                            {log.instance_name}
                          </div>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-text-muted shrink-0">
                        {log.time}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
