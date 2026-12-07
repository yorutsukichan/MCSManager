"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { computeThumbMetrics, type ThumbMetrics } from "@/lib/scrollbar";

export interface ScrollAreaProps extends React.HTMLAttributes<HTMLDivElement> {
  viewportClassName?: string;
  orientation?: "vertical" | "horizontal" | "both";
}

export function ScrollArea({
  className,
  viewportClassName,
  orientation = "vertical",
  children,
  ...props
}: ScrollAreaProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [vThumb, setVThumb] = useState<ThumbMetrics>({ visible: false, size: 0, offset: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ y: number; scrollTop: number } | null>(null);

  const updateThumb = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    setVThumb(computeThumbMetrics(el.clientHeight, el.scrollHeight, el.scrollTop));
  }, []);

  useEffect(() => {
    updateThumb();
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(updateThumb);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [updateThumb]);

  const onThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    if (!el) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = { y: e.clientY, scrollTop: el.scrollTop };
  };

  const onThumbPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    if (!el || !dragStartRef.current) return;
    const deltaY = e.clientY - dragStartRef.current.y;
    const trackSpace = Math.max(1, el.clientHeight - vThumb.size);
    const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
    el.scrollTop = dragStartRef.current.scrollTop + (deltaY / trackSpace) * maxScroll;
  };

  const onThumbPointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const overflowClass =
    orientation === "horizontal"
      ? "overflow-x-auto overflow-y-hidden"
      : orientation === "both"
        ? "overflow-auto"
        : "overflow-y-auto overflow-x-hidden";

  return (
    <div className={cn("relative min-h-0 min-w-0 group/scroll", className)} {...props}>
      <div
        ref={viewportRef}
        onScroll={updateThumb}
        className={cn("h-full w-full", overflowClass, viewportClassName)}
      >
        {children}
      </div>
      {orientation !== "horizontal" && vThumb.visible && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 bottom-0 w-3 z-10"
        >
          <div
            onPointerDown={onThumbPointerDown}
            onPointerMove={onThumbPointerMove}
            onPointerUp={onThumbPointerUp}
            onPointerCancel={onThumbPointerUp}
            style={{
              height: `${vThumb.size}px`,
              transform: `translateY(${vThumb.offset}px)`
            }}
            className={cn(
              "pointer-events-auto w-3 rounded-pill border-[3px] border-transparent bg-clip-content transition-opacity duration-150 cursor-pointer",
              dragging
                ? "opacity-100 bg-[var(--scrollbar-thumb-hover)]"
                : "opacity-0 group-hover/scroll:opacity-100 bg-[var(--scrollbar-thumb)] hover:bg-[var(--scrollbar-thumb-hover)]"
            )}
          />
        </div>
      )}
    </div>
  );
}
