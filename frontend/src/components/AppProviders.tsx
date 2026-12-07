"use client";

import React from "react";
import { I18nProvider } from "@/lib/i18n";
import { AppearanceProvider } from "@/lib/appearance";
import { DialogProvider } from "@/components/ui/DialogProvider";
import { UploadProvider } from "@/lib/uploadManager";
import { AuthProvider, useAuth } from "@/lib/auth";

function I18nWithServerLocale({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  return <I18nProvider initialLocale={status?.language}>{children}</I18nProvider>;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AppearanceProvider>
      <DialogProvider>
        <UploadProvider>
          <AuthProvider>
            <I18nWithServerLocale>{children}</I18nWithServerLocale>
          </AuthProvider>
        </UploadProvider>
      </DialogProvider>
    </AppearanceProvider>
  );
}
