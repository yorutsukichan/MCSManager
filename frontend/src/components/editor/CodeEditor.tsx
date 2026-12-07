"use client";

import React, { useEffect, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers, highlightActiveLine } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { searchKeymap } from "@codemirror/search";
import { json } from "@codemirror/lang-json";
import { javascript } from "@codemirror/lang-javascript";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { python } from "@codemirror/lang-python";
import { xml } from "@codemirror/lang-xml";

function detectLangExtension(filename?: string) {
  const ext = (filename || "").split(".").pop()?.toLowerCase();
  switch (ext) {
    case "json":
      return [json()];
    case "js":
    case "jsx":
    case "ts":
    case "tsx":
    case "mjs":
    case "cjs":
      return [javascript({ typescript: ext.startsWith("ts") })];
    case "html":
    case "htm":
      return [html()];
    case "css":
    case "scss":
      return [css()];
    case "py":
      return [python()];
    case "xml":
    case "svg":
      return [xml()];
    default:
      return [];
  }
}

export function CodeEditor({
  value,
  onChange,
  filename,
  readOnly = false,
  height = "460px"
}: {
  value: string;
  onChange?: (val: string) => void;
  filename?: string;
  readOnly?: boolean;
  height?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const theme = EditorView.theme({
      "&": {
        height,
        backgroundColor: "var(--block-soft)",
        color: "var(--ink)",
        fontSize: "12.5px",
        fontFamily: "var(--ui-mono)",
        borderRadius: "10px",
        border: "1px solid var(--hairline-soft)"
      },
      ".cm-scroller": {
        overflow: "auto",
        fontFamily: "var(--ui-mono)",
        lineHeight: "1.55"
      },
      ".cm-gutters": {
        backgroundColor: "var(--canvas-soft)",
        color: "var(--text-faint)",
        borderRight: "1px solid var(--hairline-soft)"
      },
      ".cm-activeLine": {
        backgroundColor: "color-mix(in srgb, var(--ink) 4%, transparent)"
      },
      ".cm-cursor": {
        borderLeftColor: "var(--ink)"
      },
      "&.cm-focused": {
        outline: "none"
      }
    });

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap]),
        theme,
        EditorState.readOnly.of(readOnly),
        ...detectLangExtension(filename),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current?.(update.state.doc.toString());
          }
        })
      ]
    });

    const view = new EditorView({ state, parent: el });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [filename, height, readOnly]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value }
      });
    }
  }, [value]);

  return <div ref={hostRef} className="w-full overflow-hidden rounded-card" />;
}
