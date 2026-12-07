import { INSTANCE_STATUS } from "@/types";
import type { PresenceStatus } from "@/components/ui";

export function getInstancePresence(status?: number): {
  presence: PresenceStatus;
  label: string;
} {
  switch (status) {
    case INSTANCE_STATUS.RUNNING:
      return { presence: "online", label: "Running" };
    case INSTANCE_STATUS.STARTING:
      return { presence: "idle", label: "Starting" };
    case INSTANCE_STATUS.STOPPING:
      return { presence: "idle", label: "Stopping" };
    case INSTANCE_STATUS.BUSY:
      return { presence: "dnd", label: "Busy" };
    case INSTANCE_STATUS.STOPPED:
    default:
      return { presence: "offline", label: "Stopped" };
  }
}
