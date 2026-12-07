"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { Button, Card, Spinner } from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { CodeEditor } from "@/components/editor/CodeEditor";
import { instanceApi } from "@/lib/api";

export default function MarketEditorPage() {
  const { toast } = useDialog();
  const [text, setText] = useState("{\n  \"packages\": []\n}");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    instanceApi
      .quickInstallList()
      .then((res) => setText(JSON.stringify(res, null, 2)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleExport = () => {
    try {
      JSON.parse(text);
      const blob = new Blob([text], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "market-templates.json";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Exported JSON");
    } catch {
      toast.error("Invalid JSON syntax");
    }
  };

  return (
    <AppShell
      title="Market Template Editor"
      actions={
        <Button variant="primary" size="sm" onClick={handleExport}>
          <Download className="size-3.5" />
          Export JSON
        </Button>
      }
    >
      <Card>
        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : (
          <CodeEditor value={text} onChange={setText} filename="market.json" height="600px" />
        )}
      </Card>
    </AppShell>
  );
}
