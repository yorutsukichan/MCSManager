"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus, RefreshCw, ArrowLeft } from "lucide-react";
import prettyBytes from "pretty-bytes";
import { AppShell } from "@/components/shell/AppShell";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  Spinner,
  TableHead,
  TableRow,
  Tabs,
  Td,
  Th
} from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { envImageApi } from "@/lib/api";
import { ROUTES } from "@/lib/routes";

function NodeImagesContent() {
  const params = useSearchParams();
  const daemonId = params.get("daemonId") || "";
  const { toast } = useDialog();

  const [tab, setTab] = useState("images");
  const [images, setImages] = useState<any[]>([]);
  const [containers, setContainers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!daemonId) return;
    setLoading(true);
    try {
      const [imgs, ctrs] = await Promise.all([
        envImageApi.images(daemonId).catch(() => []),
        envImageApi.containers(daemonId).catch(() => [])
      ]);
      setImages(Array.isArray(imgs) ? imgs : []);
      setContainers(Array.isArray(ctrs) ? ctrs : []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [daemonId, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AppShell
      title="Docker Environment"
      subtitle={`Node ${daemonId.slice(0, 12)}`}
      actions={
        <>
          <Link href={ROUTES.NODES}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="size-3.5" />
              Nodes
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
          <Link href={`${ROUTES.NODES_IMAGES_NEW}?daemonId=${encodeURIComponent(daemonId)}`}>
            <Button variant="primary" size="sm">
              <Plus className="size-3.5" />
              Build Image
            </Button>
          </Link>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Tabs
          activeKey={tab}
          onChange={setTab}
          items={[
            { key: "images", label: "Images", badge: images.length },
            { key: "containers", label: "Containers", badge: containers.length }
          ]}
        />

        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : tab === "images" ? (
          images.length === 0 ? (
            <EmptyState title="No Docker images found" />
          ) : (
            <DataTable>
              <TableHead>
                <TableRow>
                  <Th>Tag</Th>
                  <Th>ID</Th>
                  <Th>Size</Th>
                </TableRow>
              </TableHead>
              <tbody>
                {images.map((img, i) => (
                  <TableRow key={img.Id || i}>
                    <Td className="font-mono font-semibold">
                      {(img.RepoTags || ["<none>"]).join(", ")}
                    </Td>
                    <Td className="font-mono text-[12px] text-text-muted">
                      {String(img.Id || "").slice(0, 19)}
                    </Td>
                    <Td className="font-mono text-[12px]">
                      {img.Size ? prettyBytes(img.Size) : "—"}
                    </Td>
                  </TableRow>
                ))}
              </tbody>
            </DataTable>
          )
        ) : containers.length === 0 ? (
          <EmptyState title="No containers found" />
        ) : (
          <DataTable>
            <TableHead>
              <TableRow>
                <Th>Name</Th>
                <Th>Image</Th>
                <Th>State</Th>
                <Th>Status</Th>
              </TableRow>
            </TableHead>
            <tbody>
              {containers.map((c, i) => (
                <TableRow key={c.Id || i}>
                  <Td className="font-mono font-semibold">
                    {(c.Names || []).join(", ") || String(c.Id || "").slice(0, 12)}
                  </Td>
                  <Td className="font-mono text-[12px] text-text-muted">{c.Image}</Td>
                  <Td>
                    <Badge>{c.State}</Badge>
                  </Td>
                  <Td className="text-[12.5px] text-text-muted">{c.Status}</Td>
                </TableRow>
              ))}
            </tbody>
          </DataTable>
        )}
      </div>
    </AppShell>
  );
}

export default function NodeImagesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh w-screen items-center justify-center bg-canvas">
          <Spinner />
        </div>
      }
    >
      <NodeImagesContent />
    </Suspense>
  );
}
