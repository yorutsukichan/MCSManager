"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { authApi, setApiAuthToken } from "./api";
import { mapLegacyHashRoute, ROUTES } from "./routes";
import { Spinner } from "@/components/ui";
import { ROLE, type LoginUserInfo, type PanelStatus } from "@/types";

interface AuthContextValue {
  status: PanelStatus | null;
  user: LoginUserInfo | null;
  loading: boolean;
  isAdmin: boolean;
  isLogged: boolean;
  refreshStatus: () => Promise<PanelStatus | null>;
  refreshUser: (advanced?: boolean) => Promise<LoginUserInfo | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  status: null,
  user: null,
  loading: true,
  isAdmin: false,
  isLogged: false,
  refreshStatus: async () => null,
  refreshUser: async () => null,
  logout: async () => {}
});

const PUBLIC_PREFIXES = ["/login", "/install", "/sso/bind", "/sso/callback", "/404"];
const ADMIN_PREFIXES = ["/overview", "/instances", "/nodes", "/users", "/audit", "/market", "/settings"];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [status, setStatus] = useState<PanelStatus | null>(null);
  const [user, setUser] = useState<LoginUserInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshStatus = useCallback(async () => {
    try {
      const res = await authApi.status();
      setStatus(res);
      return res;
    } catch {
      return null;
    }
  }, []);

  const refreshUser = useCallback(async (advanced = false) => {
    try {
      const res = await authApi.userInfo(advanced);
      if (res?.token) setApiAuthToken(res.token);
      setUser(res);
      return res;
    } catch {
      setApiAuthToken("");
      setUser(null);
      return null;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore logout error
    } finally {
      setApiAuthToken("");
      setUser(null);
      router.replace(ROUTES.LOGIN);
    }
  }, [router]);

  // Initial bootstrap + legacy hash redirect
  useEffect(() => {
    let active = true;
    (async () => {
      if (typeof window !== "undefined" && window.location.hash.startsWith("#/")) {
        const mapped = mapLegacyHashRoute(window.location.hash);
        if (mapped) {
          window.history.replaceState(null, "", mapped);
          router.replace(mapped);
        }
      }
      const st = await refreshStatus();
      if (st?.isInstall) {
        await refreshUser();
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshStatus, refreshUser, router]);

  // Route guard
  useEffect(() => {
    if (loading) return;
    const cleanPath = (pathname || "/").replace(/\/+$/, "") || "/";

    if (status && !status.isInstall && cleanPath !== ROUTES.INSTALL) {
      router.replace(ROUTES.INSTALL);
      return;
    }

    const isPublic = PUBLIC_PREFIXES.some((p) => cleanPath === p || cleanPath.startsWith(`${p}/`));
    if (isPublic) {
      if (cleanPath === ROUTES.LOGIN && user?.token) {
        router.replace(user.permission >= ROLE.ADMIN ? ROUTES.INSTANCES : ROUTES.MY_INSTANCES);
      }
      return;
    }

    if (!user?.token) {
      router.replace(ROUTES.LOGIN);
      return;
    }

    if (cleanPath === "/") {
      router.replace(user.permission >= ROLE.ADMIN ? ROUTES.INSTANCES : ROUTES.MY_INSTANCES);
      return;
    }

    const requiresAdmin = ADMIN_PREFIXES.some(
      (p) => cleanPath === p || cleanPath.startsWith(`${p}/`)
    );
    if (requiresAdmin && user.permission < ROLE.ADMIN) {
      router.replace(ROUTES.MY_INSTANCES);
    }
  }, [loading, pathname, router, status, user]);

  const isAdmin = Boolean(user && user.permission >= ROLE.ADMIN);
  const isLogged = Boolean(user?.token);

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        loading,
        isAdmin,
        isLogged,
        refreshStatus,
        refreshUser,
        logout
      }}
    >
      {loading ? (
        <div className="flex h-dvh w-screen items-center justify-center bg-canvas ac-glass-gap">
          <Spinner className="size-6" />
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
