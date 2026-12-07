"use client";

import { Spinner } from "@/components/ui";

export default function HomePage() {
  return (
    <div className="flex h-dvh w-screen items-center justify-center bg-canvas ac-glass-gap">
      <Spinner className="size-6" />
    </div>
  );
}
