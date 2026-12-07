export enum ROLE {
  GUEST = 0,
  USER = 1,
  ADMIN = 10
}

export enum INSTANCE_STATUS {
  BUSY = -1,
  STOPPED = 0,
  STOPPING = 1,
  STARTING = 2,
  RUNNING = 3
}

export interface PanelSettings {
  canFileManager: boolean;
  allowUsePreset: boolean;
  businessMode: boolean;
  businessId?: string;
  allowChangeCmd: boolean;
  panelId?: string;
  ssoEnabled?: boolean;
  ssoOnlyMode?: boolean;
  ssoAutoRedirect?: boolean;
  ssoProviderName?: string;
  ssoProviderIcon?: string;
  [key: string]: any;
}

export interface PanelStatus {
  isInstall: boolean;
  language: string;
  versionChange?: boolean;
  settings: PanelSettings;
}

export interface UserInstanceRef {
  instanceUuid: string;
  daemonId: string;
  nickname?: string;
  status?: number;
  hostIp?: string;
  hostPort?: number;
  config?: Record<string, any>;
}

export interface LoginUserInfo {
  uuid: string;
  userName: string;
  loginTime: string;
  registerTime: string;
  instances: UserInstanceRef[];
  permission: number;
  apiKey: string;
  isInit: boolean;
  secret: string;
  open2FA: boolean;
  token: string;
  ssoBound?: boolean;
  ssoSub?: string;
}

export interface InstanceConfig {
  nickname: string;
  startCommand: string;
  stopCommand: string;
  cwd: string;
  ie: string;
  oe: string;
  createDatetime: number;
  lastDatetime: number;
  type: string;
  tag: string[];
  endTime: number;
  fileCode: string;
  processType: "general" | "docker";
  updateCommand: string;
  crlf: number;
  category: number;
  enableRcon?: boolean;
  rconPassword?: string;
  rconPort?: number;
  rconIp?: string;
  actionCommandList?: Array<{ name: string; command: string }>;
  terminalOption: {
    haveColor: boolean;
    pty: boolean;
    ptyWindowCol: number;
    ptyWindowRow: number;
  };
  eventTask: {
    autoStart: boolean;
    autoRestart: boolean;
    autoRestartMaxTimes?: number;
    ignore: boolean;
  };
  docker: {
    containerName: string;
    image: string;
    ports: string[];
    extraVolumes: string[];
    memory: number;
    memorySwap?: number;
    memorySwappiness?: number;
    networkMode: string;
    networkAliases: string[];
    cpusetCpus: string;
    cpuUsage: number;
    maxSpace: number;
    io: number;
    network: number;
    workingDir: string;
    env: string[];
    changeWorkdir?: boolean;
    gpuEnabled?: boolean;
    gpuCount?: number;
    gpuDeviceIds?: string[];
    gpuDriver?: string;
  };
  pingConfig: {
    ip: string;
    port: number;
    type: number;
  };
  extraServiceConfig?: {
    openFrpTunnelId?: string;
    openFrpToken?: string;
    isOpenFrp?: boolean;
  };
}

export interface InstanceDetail {
  instanceUuid: string;
  started: number;
  autoRestarted: number;
  status: number;
  info: {
    currentPlayers: number;
    maxPlayers: number;
    version: string;
    fileLock: number;
    playersChart: Array<{ value: string }>;
    openFrpStatus: boolean;
    latency: number;
    cpuUsage?: number;
    memoryUsage?: number;
    memoryLimit?: number;
    memoryUsagePercent?: number;
    rxBytes?: number;
    txBytes?: number;
    rxRate?: number;
    txRate?: number;
    readBytes?: number;
    writeBytes?: number;
    readRate?: number;
    writeRate?: number;
    storageUsage?: number;
    storageLimit?: number;
    allocatedPorts?: Array<{ host: number; container: number; protocol: string }>;
  };
  config: InstanceConfig;
  space?: number;
  processInfo?: {
    cpu: number;
    memory: number;
    ppid: number;
    pid: number;
    ctime: number;
    elapsed: number;
    timestamp: number;
  };
}

export interface NodeStatus {
  uuid: string;
  ip: string;
  port: number;
  prefix: string;
  available: boolean;
  remarks: string;
  version?: string;
  remoteMappings?: Array<{
    from: { addr: string; prefix: string };
    to: { addr: string; prefix: string };
  }>;
  instance?: {
    running: number;
    total: number;
  };
  system?: {
    type: string;
    hostname: string;
    platform: string;
    release: string;
    uptime: number;
    cwd: string;
    loadavg: number[];
    freemem: number;
    cpuUsage: number;
    memUsage: number;
    totalmem: number;
    processCpu: number;
    processMem: number;
  };
  cpuMemChart?: Array<{ cpu: number; mem: number }>;
}

export interface OverviewData {
  version: string;
  specifiedDaemonVersion: string;
  process: {
    cpu: number;
    memory: number;
    cwd: string;
  };
  record: {
    logined: number;
    illegalAccess: number;
    banips: number;
    loginFailed: number;
  };
  system: {
    user: { uid: number; gid: number; username: string };
    time: number;
    totalmem: number;
    freemem: number;
    type: string;
    version: string;
    node: string;
    hostname: string;
    loadavg: number[];
    platform: string;
    release: string;
    uptime: number;
    cpu: number;
  };
  chart: {
    system: Array<{ cpu: number; mem: number }>;
    request: Array<{ value: number; totalInstance: number; runningInstance: number }>;
  };
  remoteCount: {
    available: number;
    total: number;
  };
  remote: NodeStatus[];
}

export interface FileItem {
  name: string;
  size: number;
  time: string;
  mode: number;
  type: number; // 0 = dir, 1 = file
}

export interface ScheduleTask {
  instanceUuid: string;
  name: string;
  count: number;
  time: string;
  action: string;
  payload: string;
  type: number; // 1 = interval, 2 = cron, 3 = once
}

export interface OperationLogItem {
  type: string;
  time: string;
  operator_ip?: string;
  operator_name?: string;
  daemon_id?: string;
  instance_id?: string;
  instance_name?: string;
  target_user_name?: string;
  [key: string]: any;
}

export interface StreamChannelResult {
  password: string;
  addr: string;
  prefix: string;
  remoteMappings?: Array<{
    from: { addr: string; prefix: string };
    to: { addr: string; prefix: string };
  }>;
}
