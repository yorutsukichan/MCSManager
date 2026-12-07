"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Folder,
  FileText,
  Upload,
  FolderPlus,
  FilePlus,
  Trash2,
  Download,
  RefreshCw,
  Search,
  Archive,
  Pencil,
  X,
  ChevronRight
} from "lucide-react";
import prettyBytes from "pretty-bytes";
import { AppShell } from "@/components/shell/AppShell";
import {
  Button,
  Checkbox,
  DataTable,
  EmptyState,
  IconButton,
  Input,
  Modal,
  Spinner,
  TableHead,
  TableRow,
  Td,
  Th
} from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { CodeEditor } from "@/components/editor/CodeEditor";
import { fileApi, instanceApi } from "@/lib/api";
import { getInstancePresence } from "@/lib/instanceStatus";
import { resolveDaemonEndpoint } from "@/lib/protocol";
import { useUpload } from "@/lib/uploadManager";
import type { FileItem, InstanceDetail } from "@/types";

const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp"]);
const ARCHIVE_EXTS = new Set(["zip", "tar", "gz", "tgz", "7z", "rar"]);

function joinPath(base: string, name: string) {
  const clean = base === "/" ? "" : base.replace(/\/+$/, "");
  return `${clean}/${name}`;
}

function FilesWorkspace() {
  const params = useSearchParams();
  const daemonId = params.get("daemonId") || "";
  const instanceId = params.get("instanceId") || "";

  const { confirm, prompt, toast } = useDialog();
  const { uploadFiles } = useUpload();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [instance, setInstance] = useState<InstanceDetail | null>(null);
  const [cwd, setCwd] = useState("/");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);

  // Editor modal
  const [editingPath, setEditingPath] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [savingFile, setSavingFile] = useState(false);

  // Lightbox (DESIGN.md §11.7)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState(1);

  const loadFiles = useCallback(async () => {
    if (!daemonId || !instanceId) return;
    setLoading(true);
    try {
      const res = await fileApi.list({
        daemonId,
        uuid: instanceId,
        target: cwd,
        page: Math.max(0, page - 1),
        page_size: 100,
        file_name: search.trim()
      });
      setItems(res.items || []);
      setTotal(res.total || 0);
      setSelected([]);
    } catch (err: any) {
      toast.error(err.message || "Failed to list files");
    } finally {
      setLoading(false);
    }
  }, [cwd, daemonId, instanceId, page, search, toast]);

  useEffect(() => {
    if (!daemonId || !instanceId) return;
    instanceApi.info(daemonId, instanceId).then(setInstance).catch(() => {});
  }, [daemonId, instanceId]);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  const openFile = async (item: FileItem) => {
    const fullPath = joinPath(cwd, item.name);
    if (item.type === 0) {
      setCwd(fullPath);
      setPage(1);
      return;
    }
    const ext = item.name.split(".").pop()?.toLowerCase() || "";
    if (IMAGE_EXTS.has(ext)) {
      try {
        const cfg = await fileApi.downloadToken(daemonId, instanceId, fullPath);
        const { baseUrl, prefix } = resolveDaemonEndpoint(cfg, "http");
        setLightboxZoom(1);
        setLightboxUrl(`${baseUrl}${prefix}/download/${cfg.password}/${encodeURIComponent(item.name)}`);
      } catch (err: any) {
        toast.error(err.message);
      }
      return;
    }
    try {
      const text = await fileApi.readFile(daemonId, instanceId, fullPath);
      setEditingPath(fullPath);
      setEditingContent(typeof text === "string" ? text : "");
    } catch (err: any) {
      toast.error(err.message || "Unable to open file");
    }
  };

  const handleSaveFile = async () => {
    if (!editingPath) return;
    setSavingFile(true);
    try {
      await fileApi.writeFile(daemonId, instanceId, editingPath, editingContent);
      toast.success("File saved");
      setEditingPath(null);
      void loadFiles();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSavingFile(false);
    }
  };

  const handleDownload = async (item: FileItem) => {
    try {
      const fullPath = joinPath(cwd, item.name);
      const cfg = await fileApi.downloadToken(daemonId, instanceId, fullPath);
      const { baseUrl, prefix } = resolveDaemonEndpoint(cfg, "http");
      window.open(
        `${baseUrl}${prefix}/download/${cfg.password}/${encodeURIComponent(item.name)}`,
        "_blank"
      );
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleNewFolder = async () => {
    const name = await prompt({ title: "New Folder", placeholder: "folder-name" });
    if (!name?.trim()) return;
    try {
      await fileApi.mkdir(daemonId, instanceId, joinPath(cwd, name.trim()));
      toast.success("Folder created");
      void loadFiles();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleNewFile = async () => {
    const name = await prompt({ title: "New File", placeholder: "config.yml" });
    if (!name?.trim()) return;
    try {
      await fileApi.touch(daemonId, instanceId, joinPath(cwd, name.trim()));
      toast.success("File created");
      void loadFiles();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleRename = async (item: FileItem) => {
    const next = await prompt({
      title: "Rename",
      defaultValue: item.name
    });
    if (!next?.trim() || next.trim() === item.name) return;
    try {
      await fileApi.move(daemonId, instanceId, [
        [joinPath(cwd, item.name), joinPath(cwd, next.trim())]
      ]);
      toast.success("Renamed");
      void loadFiles();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (names: string[]) => {
    if (names.length === 0) return;
    const ok = await confirm({
      title: `Delete ${names.length} item(s)?`,
      description: "Deleted files cannot be recovered.",
      confirmText: "Delete",
      danger: true
    });
    if (!ok) return;
    try {
      await fileApi.remove(
        daemonId,
        instanceId,
        names.map((n) => joinPath(cwd, n))
      );
      toast.success("Deleted");
      void loadFiles();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleCompress = async () => {
    if (selected.length === 0) return;
    const zipName = await prompt({
      title: "Compress to archive",
      defaultValue: "archive.zip"
    });
    if (!zipName?.trim()) return;
    try {
      await fileApi.compress(daemonId, instanceId, {
        type: 1,
        source: joinPath(cwd, zipName.trim()),
        targets: selected.map((n) => joinPath(cwd, n)),
        code: "utf-8"
      });
      toast.success("Compression task started");
      setTimeout(() => void loadFiles(), 1000);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleUnzip = async (item: FileItem) => {
    const dest = await prompt({
      title: `Extract "${item.name}" to folder`,
      defaultValue: item.name.replace(/\.[^.]+$/, "")
    });
    if (!dest?.trim()) return;
    try {
      await fileApi.compress(daemonId, instanceId, {
        type: 2,
        source: joinPath(cwd, item.name),
        targets: joinPath(cwd, dest.trim()),
        code: "utf-8"
      });
      toast.success("Extraction task started");
      setTimeout(() => void loadFiles(), 1000);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const breadcrumbs = cwd.split("/").filter(Boolean);
  const st = getInstancePresence(instance?.status);

  return (
    <AppShell
      title="File Manager"
      subtitle={`${total} items in ${cwd}`}
      instanceContext={{
        daemonId,
        instanceId,
        name: instance?.config?.nickname || instanceId.slice(0, 10),
        status: st.presence,
        statusLabel: st.label
      }}
      actions={
        <>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              if (files.length > 0) {
                void uploadFiles(daemonId, instanceId, cwd, files, () => void loadFiles());
              }
              e.target.value = "";
            }}
          />
          <Button variant="primary" size="sm" onClick={() => fileInputRef.current?.click()}>
            <Upload className="size-3.5" />
            Upload
          </Button>
          <Button variant="outline" size="sm" onClick={handleNewFolder}>
            <FolderPlus className="size-3.5" />
            Folder
          </Button>
          <Button variant="outline" size="sm" onClick={handleNewFile}>
            <FilePlus className="size-3.5" />
            File
          </Button>
          <IconButton aria-label="Refresh" size="sm" onClick={() => void loadFiles()}>
            <RefreshCw className="size-3.5" />
          </IconButton>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {/* Path breadcrumbs + search + selection toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-card bg-field ac-glass px-2.5 py-1.5 text-[13px] overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                setCwd("/");
                setPage(1);
              }}
              className="font-mono font-semibold text-ink hover:underline cursor-pointer"
            >
              /
            </button>
            {breadcrumbs.map((part, idx) => {
              const target = "/" + breadcrumbs.slice(0, idx + 1).join("/");
              return (
                <React.Fragment key={target}>
                  <ChevronRight className="size-3.5 text-text-muted shrink-0" />
                  <button
                    type="button"
                    onClick={() => {
                      setCwd(target);
                      setPage(1);
                    }}
                    className="font-mono text-ink hover:underline cursor-pointer whitespace-nowrap"
                  >
                    {part}
                  </button>
                </React.Fragment>
              );
            })}
          </div>

          <div className="relative ml-auto min-w-[180px] max-w-[260px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-text-muted" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter files..."
              className="pl-8 min-h-[34px] text-[13px]"
            />
          </div>

          {selected.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Button variant="outline" size="sm" onClick={handleCompress}>
                <Archive className="size-3.5" />
                Zip ({selected.length})
              </Button>
              <Button variant="danger" size="sm" onClick={() => handleDelete(selected)}>
                <Trash2 className="size-3.5" />
                Delete ({selected.length})
              </Button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : items.length === 0 ? (
          <EmptyState title="Empty directory" description="Upload files or create a new folder." />
        ) : (
          <DataTable>
            <TableHead>
              <TableRow>
                <Th className="w-10">
                  <Checkbox
                    checked={selected.length === items.length && items.length > 0}
                    onChange={() =>
                      setSelected(selected.length === items.length ? [] : items.map((i) => i.name))
                    }
                  />
                </Th>
                <Th>Name</Th>
                <Th>Size</Th>
                <Th>Modified</Th>
                <Th className="text-right">Actions</Th>
              </TableRow>
            </TableHead>
            <tbody>
              {items.map((item) => {
                const isSelected = selected.includes(item.name);
                const ext = item.name.split(".").pop()?.toLowerCase() || "";
                const isArchive = item.type === 1 && ARCHIVE_EXTS.has(ext);
                return (
                  <TableRow
                    key={item.name}
                    selected={isSelected}
                    onClick={() => openFile(item)}
                  >
                    <Td onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={isSelected}
                        onChange={() =>
                          setSelected((prev) =>
                            prev.includes(item.name)
                              ? prev.filter((n) => n !== item.name)
                              : [...prev, item.name]
                          )
                        }
                      />
                    </Td>
                    <Td>
                      <div className="flex items-center gap-2 font-medium text-ink">
                        {item.type === 0 ? (
                          <Folder className="size-4 text-ink shrink-0" />
                        ) : (
                          <FileText className="size-4 text-text-muted shrink-0" />
                        )}
                        <span className="truncate">{item.name}</span>
                      </div>
                    </Td>
                    <Td className="font-mono text-[12px] text-text-muted">
                      {item.type === 0 ? "—" : prettyBytes(item.size || 0)}
                    </Td>
                    <Td className="font-mono text-[12px] text-text-muted whitespace-nowrap">
                      {item.time}
                    </Td>
                    <Td className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        {isArchive && (
                          <IconButton
                            aria-label="Extract archive"
                            size="sm"
                            onClick={() => handleUnzip(item)}
                          >
                            <Archive className="size-3.5" />
                          </IconButton>
                        )}
                        {item.type === 1 && (
                          <IconButton
                            aria-label="Download"
                            size="sm"
                            onClick={() => handleDownload(item)}
                          >
                            <Download className="size-3.5" />
                          </IconButton>
                        )}
                        <IconButton
                          aria-label="Rename"
                          size="sm"
                          onClick={() => handleRename(item)}
                        >
                          <Pencil className="size-3.5" />
                        </IconButton>
                        <IconButton
                          aria-label="Delete"
                          size="sm"
                          className="text-danger hover:bg-danger/10"
                          onClick={() => handleDelete([item.name])}
                        >
                          <Trash2 className="size-3.5" />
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

      {/* File Editor Modal */}
      <Modal
        open={editingPath !== null}
        onClose={() => setEditingPath(null)}
        title={editingPath || "Edit File"}
        size="xl"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setEditingPath(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" loading={savingFile} onClick={handleSaveFile}>
              Save File
            </Button>
          </>
        }
      >
        <CodeEditor
          value={editingContent}
          onChange={setEditingContent}
          filename={editingPath || undefined}
          height="520px"
        />
      </Modal>

      {/* Lightbox (DESIGN.md §11.7) */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-scrim motion-safe:animate-backdrop-in"
          onClick={() => setLightboxUrl(null)}
          onWheel={(e) => {
            e.preventDefault();
            setLightboxZoom((z) =>
              Math.min(6, Math.max(1, Number((z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)).toFixed(2))))
            );
          }}
        >
          <button
            type="button"
            aria-label="Close lightbox"
            onClick={() => setLightboxUrl(null)}
            className="fixed top-4 right-4 z-10 flex size-11 items-center justify-center rounded-pill bg-overlay-pill text-on-overlay cursor-pointer"
          >
            <X className="size-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Preview"
            onClick={(e) => e.stopPropagation()}
            style={{ transform: `scale(${lightboxZoom})` }}
            className="max-h-[90dvh] max-w-[90vw] object-contain transition-transform duration-120"
          />
        </div>
      )}
    </AppShell>
  );
}

export default function InstanceFilesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh w-screen items-center justify-center bg-canvas">
          <Spinner />
        </div>
      }
    >
      <FilesWorkspace />
    </Suspense>
  );
}
