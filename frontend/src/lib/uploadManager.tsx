"use client";

import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import axios from "axios";
import { Upload, X, Check, AlertCircle } from "lucide-react";
import { fileApi } from "./api";
import { resolveDaemonEndpoint } from "./protocol";

const PIECE_SIZE = 2 * 1024 * 1024; // 2 MB

export interface UploadTaskItem {
  id: string;
  fileName: string;
  loaded: number;
  total: number;
  status: "uploading" | "done" | "error" | "canceled";
  error?: string;
}

interface UploadContextValue {
  tasks: UploadTaskItem[];
  uploadFiles: (
    daemonId: string,
    instanceId: string,
    uploadDir: string,
    files: File[],
    onDone?: () => void
  ) => Promise<void>;
  cancelTask: (id: string) => void;
  clearCompleted: () => void;
}

const UploadContext = createContext<UploadContextValue | null>(null);

export function UploadProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<UploadTaskItem[]>([]);
  const controllersRef = useRef<Map<string, AbortController>>(new Map());

  const updateTask = useCallback((id: string, patch: Partial<UploadTaskItem>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const uploadSingleFile = useCallback(
    async (daemonId: string, instanceId: string, uploadDir: string, file: File) => {
      const taskId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const controller = new AbortController();
      controllersRef.current.set(taskId, controller);

      setTasks((prev) => [
        ...prev,
        { id: taskId, fileName: file.name, loaded: 0, total: file.size || 1, status: "uploading" }
      ]);

      try {
        const cfg = await fileApi.uploadToken(daemonId, instanceId, uploadDir);
        const { baseUrl, prefix } = resolveDaemonEndpoint(cfg, "http");

        const initRes = await axios.post(
          `${baseUrl}${prefix}/upload-new/${cfg.password}`,
          undefined,
          {
            params: {
              filename: file.name,
              size: file.size,
              sum: `${file.name}-${file.size}-${file.lastModified}`
            },
            signal: controller.signal
          }
        );

        const uploadId: string = initRes.data?.data?.id;
        let offset: number = initRes.data?.data?.received?.reduce(
          (acc: number, r: { start: number; end: number }) => Math.max(acc, r.end),
          0
        ) ?? 0;

        if (!uploadId) {
          throw new Error("Failed to initialize upload session");
        }

        while (offset < file.size) {
          if (controller.signal.aborted) {
            updateTask(taskId, { status: "canceled" });
            return;
          }
          const end = Math.min(offset + PIECE_SIZE, file.size);
          const chunk = file.slice(offset, end);
          const form = new FormData();
          form.append("file", chunk, file.name);

          await axios.post(`${baseUrl}${prefix}/upload-piece/${uploadId}`, form, {
            params: { offset },
            headers: { "Content-Type": "multipart/form-data" },
            signal: controller.signal,
            onUploadProgress: (ev) => {
              const current = Math.min(file.size, offset + (ev.loaded || 0));
              updateTask(taskId, { loaded: current });
            }
          });

          offset = end;
          updateTask(taskId, { loaded: offset });
        }

        updateTask(taskId, { loaded: file.size || 1, status: "done" });
      } catch (err: any) {
        if (controller.signal.aborted) {
          updateTask(taskId, { status: "canceled" });
        } else {
          updateTask(taskId, {
            status: "error",
            error: err?.message || "Upload failed"
          });
        }
      } finally {
        controllersRef.current.delete(taskId);
      }
    },
    [updateTask]
  );

  const uploadFiles = useCallback(
    async (
      daemonId: string,
      instanceId: string,
      uploadDir: string,
      files: File[],
      onDone?: () => void
    ) => {
      for (const file of files) {
        await uploadSingleFile(daemonId, instanceId, uploadDir, file);
      }
      onDone?.();
    },
    [uploadSingleFile]
  );

  const cancelTask = useCallback((id: string) => {
    controllersRef.current.get(id)?.abort();
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: "canceled" } : t)));
  }, []);

  const clearCompleted = useCallback(() => {
    setTasks((prev) => prev.filter((t) => t.status === "uploading"));
  }, []);

  return (
    <UploadContext.Provider value={{ tasks, uploadFiles, cancelTask, clearCompleted }}>
      {children}
      {tasks.length > 0 && (
        <div className="fixed bottom-4 left-4 z-[55] w-[min(340px,calc(100vw-32px))] rounded-sheet border border-hairline bg-canvas-soft ac-glass p-3 shadow-[var(--shadow-modal)] motion-safe:animate-panel-in-down">
          <div className="flex items-center justify-between mb-2">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
              <Upload className="size-3.5" />
              Uploads ({tasks.filter((t) => t.status === "done").length}/{tasks.length})
            </span>
            <button
              type="button"
              onClick={clearCompleted}
              className="text-[11.5px] text-text-muted hover:text-ink cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-col gap-2 max-h-[200px] overflow-y-auto">
            {tasks.map((task) => {
              const pct = Math.min(100, Math.round((task.loaded / Math.max(1, task.total)) * 100));
              return (
                <div key={task.id} className="rounded-card bg-field px-2.5 py-2">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="truncate text-ink font-medium">{task.fileName}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {task.status === "uploading" && (
                        <>
                          <span className="text-text-muted font-mono text-[11px]">{pct}%</span>
                          <button
                            type="button"
                            onClick={() => cancelTask(task.id)}
                            className="text-text-muted hover:text-danger cursor-pointer"
                            aria-label="Cancel upload"
                          >
                            <X className="size-3.5" />
                          </button>
                        </>
                      )}
                      {task.status === "done" && <Check className="size-3.5 text-ink" />}
                      {task.status === "error" && <AlertCircle className="size-3.5 text-danger" />}
                    </div>
                  </div>
                  {task.status === "uploading" && (
                    <div className="mt-1.5 h-1 w-full rounded-pill bg-hairline overflow-hidden">
                      <div
                        className="h-full bg-primary transition-[width] duration-150"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                  {task.error && <p className="mt-1 text-[11px] text-danger">{task.error}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </UploadContext.Provider>
  );
}

export function useUpload() {
  const ctx = useContext(UploadContext);
  if (!ctx) throw new Error("useUpload must be used inside UploadProvider");
  return ctx;
}
