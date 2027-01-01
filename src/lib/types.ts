export interface User {
  id: number;
  uuid: string | null;
  permanent_id?: string | null;
  username: string;
  email: string;
  role: "admin" | "user";
  active: boolean;
  avatar_url?: string;
  two_factor_enabled?: boolean;
  two_factor_backup_codes_count?: number;
  discord_id?: string | null;
  discord_username?: string | null;
  discord_avatar?: string | null;
  created_at?: string;
  identities?: UserIdentity[];
}

export interface UserIdentity {
  id?: number;
  user_id?: number;
  provider: string;
  provider_user_id: string;
  provider_username?: string;
  provider_email?: string;
  provider_avatar?: string;
  linked_at?: string;
}

export interface SiteSettings {
  site_name?: string;
  site_description?: string;
  site_icon?: string;
  site_icon_url?: string;
  site_favicon?: string;
  site_favicon_url?: string;
  og_image?: string;
  og_image_url?: string;
  seo_description?: string;
  allow_registration?: string | boolean;
  site_bg_type?: "none" | "image" | "video";
  site_bg_url?: string;
  site_bg_opacity?: string;
  site_bg_blur?: string;
}

export interface BootstrapPayload {
  page: string;
  portalMode: "user" | "admin";
  activeTab: string;
  user: User | null;
  csrfToken: string;
  settings: SiteSettings;
  allowRegistration: boolean;
  setupLocked: boolean;
  panelVersion: string;
  serverId: number | null;
  nodeId: number | null;
  tab: string | null;
  initialStats: {
    servers: number;
    nodes: number;
    users: number;
    panelVersion: string;
  } | null;
}

export interface ServerItem {
  id: number;
  user_id: number;
  username?: string;
  node_id: number;
  node_name?: string;
  node_location?: string;
  node_country?: string;
  vmid: number;
  type: "qemu" | "lxc";
  pve_node?: string;
  name: string;
  status?: string;
  uptime?: number;
  cpu?: number;
  mem?: number;
  maxmem?: number;
  disk?: number;
  maxdisk?: number;
  netin?: number;
  netout?: number;
  os_type?: string;
  os_label?: string;
  provision_mode?: string;
  is_suspended?: boolean | number;
  suspended_at?: string | null;
  suspend_reason?: string | null;
  expires_at?: string | null;
  duration_days?: number | null;
  is_expired?: boolean;
  days_left?: number | null;
  expiry_status?: string;
  created_at?: string;
}

export interface NodeItem {
  id: number;
  name: string;
  host: string;
  port: number;
  token_id: string;
  tls_verify: number | boolean;
  enabled: number | boolean;
  muted: number | boolean;
  location?: string;
  country_code?: string;
  created_at?: string;
  status?: string;
  reason?: string | null;
  message?: string | null;
  updated_at?: string | null;
}

export interface AuditLogItem {
  id?: number;
  user_id?: number | null;
  username?: string | null;
  action: string;
  details: string;
  ip?: string | null;
  created_at: string;
}

export interface ClusterTaskItem {
  upid?: string;
  node?: string;
  node_name?: string;
  type?: string;
  id?: string;
  user?: string;
  status?: string;
  starttime?: number;
  endtime?: number;
}

export interface TemplateItem {
  id: number;
  name: string;
  type: "qemu" | "lxc";
  node_id?: number;
  node_name?: string;
  node_host?: string;
  template_source?: string;
  cores?: number;
  sockets?: number;
  cpu?: string;
  memory?: number;
  swap?: number;
  balloon?: number;
  disk_size?: number;
  storage?: string;
  bridge?: string;
  net_model?: string;
  netif_name?: string;
  gateway?: string;
  cidr?: string;
  nameservers?: string;
  onboot?: number;
  unprivileged?: number;
  nesting?: number;
  qemu_agent?: number;
  total_ips?: number;
  available_ips?: number;
  used_ips?: number;
  next_ip?: string | null;
  created_at?: string;
}

export interface TemplateIpItem {
  id: number;
  template_id: number;
  ip_address: string;
  cidr?: string;
  gateway?: string;
  status: "available" | "used";
  server_id?: number | null;
  assigned_vmid?: number | null;
  assigned_at?: string | null;
}

export interface ApiKeyItem {
  id: number;
  name: string;
  key_prefix: string;
  key_token?: string;
  scopes: string;
  allowed_ips?: string;
  rate_limit: number;
  expires_at?: string | null;
  active: number;
  request_count: number;
  last_used_at?: string | null;
  last_used_ip?: string | null;
  created_at: string;
  user_id: number;
  user_name?: string;
}

export interface AdminOverviewData {
  version?: {
    installed: string;
    latest: string | null;
    status: string;
    error?: string | null;
    checkedAt?: string;
  };
  users: number;
  activeUsers: number;
  disabledUsers: number;
  nodes: number;
  servers: number;
  suspendedServers: number;
  enabledNodes: number;
  disabledNodes: number;
  offlineNodes: Array<{ id: number; name: string; reason?: string; message?: string }>;
  nodeHealth: Array<{
    id: number;
    name: string;
    status: string;
    muted?: boolean;
    location?: string;
    cpu?: number;
    mem?: number;
    maxmem?: number;
    disk?: number;
    maxdisk?: number;
    uptime?: number;
    message?: string;
  }>;
  failedTasks: ClusterTaskItem[];
  depletedTemplates: Array<{ id: number; name: string; node_name?: string; total_ips: number; avail_ips: number }>;
  errorAuditLogs: AuditLogItem[];
  capacity: {
    memUsed: number;
    memTotal: number;
    diskUsed: number;
    diskTotal: number;
    totalIps: number;
    availableIps: number;
    templatesCount: number;
  };
  recentLogs: AuditLogItem[];
}
