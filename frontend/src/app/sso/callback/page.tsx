"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ROUTES } from "@/lib/routes";
import { ROLE } from "@/types";

export default function SsoCallbackPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  useEffect(() => {
    refreshUser()
      .then((u) => {
        if (u?.token) {
          router.replace(u.permission >= ROLE.ADMIN ? ROUTES.INSTANCES : ROUTES.MY_INSTANCES);
        } else {
          router.replace(ROUTES.LOGIN);
        }
      })
      .catch(() => router.replace(ROUTES.LOGIN));
  }, [refreshUser, router]);

  return (
    <div className="flex h-dvh w-screen items-center justify-center bg-canvas">
      <Spinner />
    </div>
  );
}
