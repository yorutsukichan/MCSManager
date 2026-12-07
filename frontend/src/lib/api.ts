import axios, { type AxiosRequestConfig } from "axios";
import type {
  FileItem,
  InstanceDetail,
  LoginUserInfo,
  NodeStatus,
  OperationLogItem,
  OverviewData,
  PanelStatus,
  ScheduleTask,
  StreamChannelResult
} from "@/types";

let authToken = "";

export function setApiAuthToken(token: string) {
  authToken = token || "";
}

export function getApiAuthToken(): string {
  return authToken;
}

function resolveApiUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return url.startsWith("/") ? url : `/${url}`;
}

const http = axios.create({
  timeout: 30000,
  headers: {
    "X-Requested-With": "XMLHttpRequest"
  }
});

export async function apiRequest<T = any>(config: AxiosRequestConfig): Promise<T> {
  const url = config.url ? resolveApiUrl(config.url) : "";
  const params = {
    ...(config.params || {}),
    ...(authToken ? { token: authToken } : {})
  };
  try {
    const res = await http.request({
      ...config,
      url,
      params
    });
    const body = res.data;
    if (body && typeof body === "object" && "status" in body && "data" in body) {
      if (body.status !== 200) {
        throw new Error(typeof body.data === "string" ? body.data : `Error ${body.status}`);
      }
      return body.data as T;
    }
    return body as T;
  } catch (err: any) {
    const data = err?.response?.data;
    if (data && typeof data === "object" && "data" in data && typeof data.data === "string") {
      throw new Error(data.data);
    }
    if (typeof data === "string" && data.trim()) {
      throw new Error(data);
    }
    throw err instanceof Error ? err : new Error(String(err));
  }
}

export const authApi = {
  status: () => apiRequest<PanelStatus>({ url: "/api/auth/status", method: "GET" }),
  loginInfo: () => apiRequest<{ loginInfo?: string }>({ url: "/api/auth/login_info", method: "GET" }),
  login: (data: { username: string; password: string; code?: string }) =>
    apiRequest<string>({ url: "/api/auth/login", method: "POST", data }),
  logout: () => apiRequest<boolean>({ url: "/api/auth/logout", method: "GET" }),
  install: (data: { username: string; password: string }) =>
    apiRequest<boolean>({ url: "/api/auth/install", method: "POST", data }),
  installSettings: (data: { language: string }) =>
    apiRequest<boolean>({ url: "/api/overview/install", method: "PUT", data }),
  userInfo: (advanced = false) =>
    apiRequest<LoginUserInfo>({
      url: "/api/auth/",
      method: "GET",
      params: advanced ? { advanced: true } : undefined
    }),
  ssoConfig: () =>
    apiRequest<{
      enabled: boolean;
      onlyMode?: boolean;
      autoRedirect?: boolean;
      providerName?: string;
      providerIcon?: string;
    } | null>({ url: "/api/auth/sso/config", method: "GET" }),
  ssoBindStatus: () =>
    apiRequest<{ pending: boolean } | null>({ url: "/api/auth/sso/bind-status", method: "GET" }),
  ssoBind: (data: { username: string; password: string; code?: string }) =>
    apiRequest<boolean>({ url: "/api/auth/sso/bind", method: "POST", data }),
  ssoBindCurrent: () => apiRequest<boolean>({ url: "/api/auth/sso/bind-current", method: "POST" }),
  ssoUnbind: () => apiRequest<boolean>({ url: "/api/auth/sso/unbind", method: "PUT" })
};

export const userApi = {
  search: (params: { userName?: string; page?: number; page_size?: number; role?: string }) =>
    apiRequest<{ page: number; pageSize: number; maxPage: number; total: number; data: LoginUserInfo[] }>({
      url: "/api/auth/search",
      method: "GET",
      params
    }),
  create: (data: { username: string; password: string; permission: number }) =>
    apiRequest<{ uuid: string }>({ url: "/api/auth", method: "POST", data }),
  update: (data: { uuid: string; config: Record<string, any> }) =>
    apiRequest<boolean>({ url: "/api/auth", method: "PUT", data }),
  remove: (uuids: string[]) => apiRequest<boolean>({ url: "/api/auth", method: "DELETE", data: uuids }),
  setApiKey: (enable: boolean) =>
    apiRequest<string>({ url: "/api/auth/api", method: "PUT", data: { enable } }),
  updatePassword: (data: { passWord: string }) =>
    apiRequest<boolean>({ url: "/api/auth/update", method: "PUT", data }),
  bind2FA: () => apiRequest<string>({ url: "/api/auth/bind2fa", method: "POST" }),
  confirm2FA: (data: { TOTPCode: string; enable: boolean }) =>
    apiRequest<boolean>({ url: "/api/auth/confirm2fa", method: "POST", data })
};

export const overviewApi = {
  info: () => apiRequest<OverviewData>({ url: "/api/overview", method: "GET" }),
  operationLogs: (limit = 20) =>
    apiRequest<OperationLogItem[]>({
      url: "/api/overview/operation_logs",
      method: "GET",
      params: { limit }
    }),
  searchOperationLogs: (params: Record<string, any>) =>
    apiRequest<{ logs: OperationLogItem[]; total?: number }>({
      url: "/api/overview/operation_logs/search",
      method: "GET",
      params
    })
};

export const settingsApi = {
  get: () => apiRequest<Record<string, any>>({ url: "/api/overview/setting", method: "GET" }),
  set: (data: Record<string, any>) =>
    apiRequest<boolean>({ url: "/api/overview/setting", method: "PUT", data })
};

export const layoutApi = {
  get: () => apiRequest<string>({ url: "/api/overview/layout", method: "GET" }),
  set: (config: IPageLayoutConfig[]) =>
    apiRequest<boolean>({ url: "/api/overview/layout", method: "POST", data: config }),
  reset: () => apiRequest<void>({ url: "/api/overview/layout", method: "DELETE" }),
  uploadAsset: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return apiRequest<string>({
      url: "/api/overview/upload_assets",
      method: "POST",
      data: fd,
      headers: { "Content-Type": "multipart/form-data" }
    });
  }
};

export const nodeApi = {
  list: () => apiRequest<NodeStatus[]>({ url: "/api/service/remote_services_list", method: "GET" }),
  add: (data: Record<string, any>) =>
    apiRequest<string>({ url: "/api/service/remote_service", method: "POST", data }),
  edit: (uuid: string, data: Record<string, any>) =>
    apiRequest<boolean>({
      url: "/api/service/remote_service",
      method: "PUT",
      params: { uuid },
      data
    }),
  remove: (uuid: string) =>
    apiRequest<boolean>({
      url: "/api/service/remote_service",
      method: "DELETE",
      params: { uuid }
    }),
  connect: (uuid: string) =>
    apiRequest<boolean>({
      url: "/api/service/link_remote_service",
      method: "GET",
      params: { uuid }
    })
};

export const instanceApi = {
  listByNode: (params: {
    daemonId: string;
    page: number;
    page_size: number;
    instance_name?: string;
    status?: string;
    tag?: string;
  }) =>
    apiRequest<{ page: number; pageSize: number; maxPage: number; data: InstanceDetail[]; allTags?: string[] }>({
      url: "/api/service/remote_service_instances",
      method: "GET",
      params
    }),
  listGlobal: async (params: {
    page: number;
    page_size: number;
    instance_name?: string;
    status?: string;
    tag?: string;
  }) => {
    const raw = await apiRequest<
      Record<string, { instances: InstanceDetail[]; maxPage: number; page: number }>
    >({
      url: "/api/service/remote_services_instances_global",
      method: "GET",
      params
    });
    const data: Array<InstanceDetail & { daemonId: string }> = [];
    let maxPage = 1;
    if (raw && typeof raw === "object") {
      for (const [daemonId, entry] of Object.entries(raw)) {
        if (entry && Array.isArray(entry.instances)) {
          maxPage = Math.max(maxPage, Number(entry.maxPage) || 1);
          for (const inst of entry.instances) {
            data.push({ ...inst, daemonId });
          }
        }
      }
    }
    return {
      page: params.page,
      pageSize: params.page_size,
      maxPage,
      data
    };
  },
  info: (daemonId: string, uuid: string) =>
    apiRequest<InstanceDetail>({
      url: "/api/instance",
      method: "GET",
      params: { daemonId, uuid }
    }),
  create: (daemonId: string, data: Record<string, any>) =>
    apiRequest<{ instanceUuid: string; config: Record<string, any> }>({
      url: "/api/instance",
      method: "POST",
      params: { daemonId },
      data
    }),
  updateAdmin: (daemonId: string, uuid: string, data: Record<string, any>) =>
    apiRequest<boolean>({
      url: "/api/instance",
      method: "PUT",
      params: { daemonId, uuid },
      data
    }),
  updateProtected: (daemonId: string, uuid: string, data: Record<string, any>) =>
    apiRequest<boolean>({
      url: "/api/protected_instance/instance_update",
      method: "PUT",
      params: { daemonId, uuid },
      data
    }),
  open: (daemonId: string, uuid: string) =>
    apiRequest<boolean>({ url: "/api/protected_instance/open", method: "GET", params: { daemonId, uuid } }),
  stop: (daemonId: string, uuid: string) =>
    apiRequest<boolean>({ url: "/api/protected_instance/stop", method: "GET", params: { daemonId, uuid } }),
  restart: (daemonId: string, uuid: string) =>
    apiRequest<boolean>({ url: "/api/protected_instance/restart", method: "GET", params: { daemonId, uuid } }),
  kill: (daemonId: string, uuid: string) =>
    apiRequest<boolean>({ url: "/api/protected_instance/kill", method: "GET", params: { daemonId, uuid } }),
  outputLog: (daemonId: string, uuid: string, size?: number) =>
    apiRequest<string>({
      url: "/api/protected_instance/outputlog",
      method: "GET",
      params: { daemonId, uuid, size }
    }),
  streamChannel: (daemonId: string, uuid: string) =>
    apiRequest<StreamChannelResult>({
      url: "/api/protected_instance/stream_channel",
      method: "POST",
      params: { daemonId, uuid }
    }),
  asyncTask: (daemonId: string, uuid: string, taskName: string, data?: Record<string, any>) =>
    apiRequest<any>({
      url: "/api/protected_instance/asynchronous",
      method: "POST",
      params: { daemonId, uuid, task_name: taskName },
      data
    }),
  reinstall: (daemonId: string, uuid: string, data: Record<string, any>) =>
    apiRequest<any>({
      url: "/api/protected_instance/install_instance",
      method: "POST",
      params: { daemonId, uuid },
      data
    }),
  batchAction: (
    action: "multi_open" | "multi_stop" | "multi_kill" | "multi_restart",
    targets: Array<{ instanceUuid: string; daemonId: string }>
  ) =>
    apiRequest<boolean>({
      url: `/api/instance/${action}`,
      method: "POST",
      data: targets
    }),
  batchDelete: (daemonId: string, uuids: string[], deleteFile = false) =>
    apiRequest<boolean>({
      url: "/api/instance",
      method: "DELETE",
      params: { daemonId },
      data: { uuids, deleteFile }
    }),
  quickInstallList: () =>
    apiRequest<{ packages: any[]; languages?: any[] }>({
      url: "/api/instance/quick_install_list",
      method: "GET"
    }),
  configFileList: (daemonId: string, uuid: string, files: string[]) =>
    apiRequest<Array<{ file: string; check: boolean }>>({
      url: "/api/protected_instance/process_config/list",
      method: "POST",
      params: { daemonId, uuid },
      data: { files }
    }),
  getConfigFile: (daemonId: string, uuid: string, fileName: string, type: string) =>
    apiRequest<any>({
      url: "/api/protected_instance/process_config/file",
      method: "GET",
      params: { daemonId, uuid, fileName, type }
    }),
  updateConfigFile: (daemonId: string, uuid: string, fileName: string, type: string, config: any) =>
    apiRequest<boolean>({
      url: "/api/protected_instance/process_config/file",
      method: "PUT",
      params: { daemonId, uuid, fileName, type },
      data: config
    }),
  schedules: (daemonId: string, uuid: string) =>
    apiRequest<ScheduleTask[]>({
      url: "/api/protected_schedule",
      method: "GET",
      params: { daemonId, uuid }
    }),
  createSchedule: (daemonId: string, uuid: string, data: Record<string, any>) =>
    apiRequest<boolean>({
      url: "/api/protected_schedule",
      method: "POST",
      params: { daemonId, uuid },
      data
    }),
  deleteSchedule: (daemonId: string, uuid: string, taskName: string) =>
    apiRequest<boolean>({
      url: "/api/protected_schedule",
      method: "DELETE",
      params: { daemonId, uuid, task_name: taskName }
    })
};

export const fileApi = {
  list: (params: {
    daemonId: string;
    uuid: string;
    target: string;
    page: number;
    page_size: number;
    file_name?: string;
  }) =>
    apiRequest<{ items: FileItem[]; page: number; pageSize: number; total: number; absolutePath: string }>({
      url: "/api/files/list",
      method: "GET",
      params: {
        ...params,
        page: Math.max(0, Number(params.page) || 0),
        file_name: params.file_name ?? ""
      }
    }),
  status: (daemonId: string, uuid: string) =>
    apiRequest<{
      instanceFileTask: number;
      globalFileTask: number;
      platform: string;
      isGlobalInstance: boolean;
      disks: string[];
      downloadTasks?: any[];
    }>({
      url: "/api/files/status",
      method: "GET",
      params: { daemonId, uuid }
    }),
  mkdir: (daemonId: string, uuid: string, target: string) =>
    apiRequest<boolean>({
      url: "/api/files/mkdir",
      method: "POST",
      params: { daemonId, uuid },
      data: { target }
    }),
  touch: (daemonId: string, uuid: string, target: string) =>
    apiRequest<boolean>({
      url: "/api/files/touch",
      method: "POST",
      params: { daemonId, uuid },
      data: { target }
    }),
  readFile: (daemonId: string, uuid: string, target: string) =>
    apiRequest<string>({
      url: "/api/files",
      method: "PUT",
      params: { daemonId, uuid },
      data: { target }
    }),
  writeFile: (daemonId: string, uuid: string, target: string, text: string) =>
    apiRequest<boolean>({
      url: "/api/files",
      method: "PUT",
      params: { daemonId, uuid },
      data: { target, text }
    }),
  remove: (daemonId: string, uuid: string, targets: string[]) =>
    apiRequest<boolean>({
      url: "/api/files",
      method: "DELETE",
      params: { daemonId, uuid },
      data: { targets }
    }),
  copy: (daemonId: string, uuid: string, targets: Array<[string, string]>) =>
    apiRequest<boolean>({
      url: "/api/files/copy",
      method: "POST",
      params: { daemonId, uuid },
      data: { targets }
    }),
  move: (daemonId: string, uuid: string, targets: Array<[string, string]>) =>
    apiRequest<boolean>({
      url: "/api/files/move",
      method: "PUT",
      params: { daemonId, uuid },
      data: { targets }
    }),
  compress: (
    daemonId: string,
    uuid: string,
    data: { type: 1 | 2; source: string; targets: string | string[]; code?: string }
  ) =>
    apiRequest<boolean>({
      url: "/api/files/compress",
      method: "POST",
      params: { daemonId, uuid },
      data
    }),
  chmod: (daemonId: string, uuid: string, target: string, chmod: number, deep = false) =>
    apiRequest<boolean>({
      url: "/api/files/chmod",
      method: "PUT",
      params: { daemonId, uuid },
      data: { target, chmod, deep }
    }),
  downloadFromUrl: (daemonId: string, uuid: string, url: string, fileName: string) =>
    apiRequest<boolean>({
      url: "/api/files/download_from_url",
      method: "POST",
      params: { daemonId, uuid },
      data: { url, file_name: fileName }
    }),
  uploadToken: (daemonId: string, uuid: string, uploadDir: string) =>
    apiRequest<StreamChannelResult>({
      url: "/api/files/upload",
      method: "POST",
      params: { daemonId, uuid, upload_dir: uploadDir }
    }),
  downloadToken: (daemonId: string, uuid: string, fileName: string) =>
    apiRequest<StreamChannelResult>({
      url: "/api/files/download",
      method: "POST",
      params: { daemonId, uuid, file_name: fileName }
    })
};

export const modApi = {
  mcVersions: () => apiRequest<string[]>({ url: "/api/mod/mc_versions", method: "GET" }),
  list: (params: { daemonId: string; uuid: string; page?: number; pageSize?: number; folder?: string }) =>
    apiRequest<{ mods: any[]; total: number; folders?: string[] }>({
      url: "/api/mod/list",
      method: "GET",
      params
    }),
  toggle: (data: { daemonId: string; uuid: string; fileName: string }) =>
    apiRequest<boolean>({ url: "/api/mod/toggle", method: "POST", data }),
  remove: (data: { daemonId: string; uuid: string; fileName: string }) =>
    apiRequest<boolean>({ url: "/api/mod/delete", method: "POST", data }),
  search: (params: Record<string, any>) =>
    apiRequest<{ mods: any[]; total: number }>({ url: "/api/mod/search", method: "GET", params }),
  versions: (params: { projectId: string; source: string; type?: string }) =>
    apiRequest<any[]>({ url: "/api/mod/versions", method: "GET", params }),
  download: (data: Record<string, any>) =>
    apiRequest<boolean>({ url: "/api/mod/download", method: "POST", data })
};

export const envImageApi = {
  images: (daemonId: string) =>
    apiRequest<any[]>({ url: "/api/environment/image", method: "GET", params: { daemonId } }),
  createImage: (daemonId: string, data: { dockerFile: string; name: string; tag: string }) =>
    apiRequest<boolean>({ url: "/api/environment/image", method: "POST", params: { daemonId }, data }),
  containers: (daemonId: string) =>
    apiRequest<any[]>({ url: "/api/environment/containers", method: "GET", params: { daemonId } }),
  networkModes: (daemonId: string) =>
    apiRequest<any[]>({ url: "/api/environment/networkModes", method: "GET", params: { daemonId } }),
  buildProgress: (daemonId: string) =>
    apiRequest<Record<string, number>>({ url: "/api/environment/progress", method: "GET", params: { daemonId } })
};

export const javaApi = {
  list: (daemonId: string, instanceId = "") =>
    apiRequest<any[]>({
      url: "/api/java_manager/list",
      method: "GET",
      params: { daemonId, instanceId }
    }),
  add: (daemonId: string, data: { name: string; path: string }) =>
    apiRequest<boolean>({ url: "/api/java_manager/add", method: "POST", params: { daemonId }, data }),
  download: (daemonId: string, data: { name: string; version: string }) =>
    apiRequest<boolean>({ url: "/api/java_manager/download", method: "POST", params: { daemonId }, data }),
  use: (daemonId: string, instanceId: string, id: string) =>
    apiRequest<boolean>({
      url: "/api/java_manager/using",
      method: "POST",
      params: { daemonId, instanceId },
      data: { id }
    }),
  remove: (daemonId: string, id: string) =>
    apiRequest<boolean>({
      url: "/api/java_manager/delete",
      method: "DELETE",
      params: { daemonId },
      data: { id }
    })
};

export const upgradeApi = {
  panelInfo: () => apiRequest<any>({ url: "/api/upgrade/panel_info", method: "GET" }),
  upgradePanel: () => apiRequest<any>({ url: "/api/upgrade/panel", method: "POST" }),
  daemonInfo: (daemonId: string) =>
    apiRequest<any>({ url: "/api/upgrade/daemon_info", method: "GET", params: { daemonId } }),
  upgradeDaemon: (daemonId: string) =>
    apiRequest<any>({ url: "/api/upgrade/daemon", method: "POST", params: { daemonId } })
};
