export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  INSTALL: "/install",
  SSO_BIND: "/sso/bind",
  SSO_CALLBACK: "/sso/callback",
  OVERVIEW: "/overview",
  INSTANCES: "/instances",
  MY_INSTANCES: "/my-instances",
  INSTANCE_CONSOLE: "/instance/console",
  INSTANCE_FILES: "/instance/files",
  INSTANCE_CONFIGS: "/instance/configs",
  INSTANCE_SCHEDULES: "/instance/schedules",
  INSTANCE_MODS: "/instance/mods",
  NODES: "/nodes",
  NODES_IMAGES: "/nodes/images",
  NODES_IMAGES_NEW: "/nodes/images/new",
  USERS: "/users",
  AUDIT: "/audit",
  MARKET_EDITOR: "/market/editor",
  SETTINGS: "/settings",
  NOT_FOUND: "/404"
} as const;

export function instanceRoute(
  section: "console" | "files" | "configs" | "schedules" | "mods",
  daemonId: string,
  instanceId: string
): string {
  const params = new URLSearchParams({ daemonId, instanceId });
  return `/instance/${section}?${params.toString()}`;
}

const LEGACY_HASH_MAP: Record<string, string> = {
  "/": ROUTES.HOME,
  "/login": ROUTES.LOGIN,
  "/install": ROUTES.INSTALL,
  "/sso/bind": ROUTES.SSO_BIND,
  "/sso/callback": ROUTES.SSO_CALLBACK,
  "/overview": ROUTES.OVERVIEW,
  "/instances": ROUTES.INSTANCES,
  "/customer": ROUTES.MY_INSTANCES,
  "/instances/terminal": ROUTES.INSTANCE_CONSOLE,
  "/instances/terminal/files": ROUTES.INSTANCE_FILES,
  "/instances/terminal/serverConfig": ROUTES.INSTANCE_CONFIGS,
  "/instances/terminal/serverConfig/fileEdit": ROUTES.INSTANCE_CONFIGS,
  "/instances/schedule": ROUTES.INSTANCE_SCHEDULES,
  "/instances/terminal/mods": ROUTES.INSTANCE_MODS,
  "/node": ROUTES.NODES,
  "/node/image": ROUTES.NODES_IMAGES,
  "/node/image/new": ROUTES.NODES_IMAGES_NEW,
  "/users": ROUTES.USERS,
  "/users/resources": ROUTES.USERS,
  "/audit": ROUTES.AUDIT,
  "/market/editor": ROUTES.MARKET_EDITOR,
  "/settings": ROUTES.SETTINGS,
  "/404": ROUTES.NOT_FOUND
};

/**
 * Maps legacy Vue hash URLs (e.g. `#/instances/terminal?daemonId=a&instanceId=b`)
 * produced by backend SSO redirects or old bookmarks to the redesigned App Router paths.
 */
export function mapLegacyHashRoute(hash: string): string | null {
  if (!hash || !hash.startsWith("#/")) return null;
  const raw = hash.slice(1); // strip leading '#'
  const qIndex = raw.indexOf("?");
  const pathname = (qIndex >= 0 ? raw.slice(0, qIndex) : raw).replace(/\/+$/, "") || "/";
  const query = qIndex >= 0 ? raw.slice(qIndex) : "";
  const mapped = LEGACY_HASH_MAP[pathname];
  if (!mapped) return null;
  return `${mapped}${query}`;
}
