"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { Button, Card, Field, Input, Spinner } from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { CodeEditor } from "@/components/editor/CodeEditor";
import { envImageApi } from "@/lib/api";
import { ROUTES } from "@/lib/routes";

const DEFAULT_DOCKERFILE = `FROM eclipse-temurin:21-jre
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
WORKDIR /workspace
`;

function NewImageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const daemonId = params.get("daemonId") || "";
  const { toast } = useDialog();

  const [name, setName] = useState("mcsm-java");
  const [tag, setTag] = useState("21");
  const [dockerFile, setDockerFile] = useState(DEFAULT_DOCKERFILE);
  const [building, setBuilding] = useState(false);

  const handleBuild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!daemonId || !name.trim()) return;
    setBuilding(true);
    try {
      await envImageApi.createImage(daemonId, {
        name: name.trim(),
        tag: tag.trim() || "latest",
        dockerFile
      });
      toast.success("Docker image build started");
      router.push(`${ROUTES.NODES_IMAGES}?daemonId=${encodeURIComponent(daemonId)}`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBuilding(false);
    }
  };

  return (
    <AppShell
      title="Build Docker Image"
      subtitle={`Node ${daemonId.slice(0, 12)}`}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            router.push(`${ROUTES.NODES_IMAGES}?daemonId=${encodeURIComponent(daemonId)}`)
          }
        >
          <ArrowLeft className="size-3.5" />
          Back
        </Button>
      }
    >
      <Card>
        <form onSubmit={handleBuild} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Image Name">
              <Input required mono value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Tag">
              <Input required mono value={tag} onChange={(e) => setTag(e.target.value)} />
            </Field>
          </div>
          <Field label="Dockerfile">
            <CodeEditor value={dockerFile} onChange={setDockerFile} height="340px" />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={building}>
              Start Build
            </Button>
          </div>
        </form>
      </Card>
    </AppShell>
  );
}

export default function NewImagePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh w-screen items-center justify-center bg-canvas">
          <Spinner />
        </div>
      }
    >
      <NewImageContent />
    </Suspense>
  );
}
