"use client";

import Link from "next/link";
import { Button } from "@/components/ui";
import { ROUTES } from "@/lib/routes";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-dvh w-screen flex-col items-center justify-center bg-canvas ac-glass-gap p-6 text-center">
      <div className="rounded-sheet border border-hairline-soft bg-canvas-soft ac-glass px-8 py-10 max-w-[400px] w-full">
        <div className="text-[12px] font-mono uppercase tracking-[0.08em] text-text-muted">404</div>
        <h1 className="mt-2 text-[24px] font-[652] text-ink">Page not found</h1>
        <p className="mt-2 text-[13.5px] text-text-muted">
          The page you requested does not exist or you do not have permission to view it.
        </p>
        <div className="mt-6">
          <Link href={ROUTES.HOME}>
            <Button variant="primary">Return Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
