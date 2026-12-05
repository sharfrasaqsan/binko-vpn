import "server-only";

import crypto from "crypto";

const BYTES_PER_GB = 1024 ** 3;
const MS_PER_DAY = 86_400_000;
const REQUEST_TIMEOUT_MS = 10_000;

export class XuiApiError extends Error {
  readonly status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "XuiApiError";
    this.status = status;
  }
}

interface XuiConfig {
  baseUrl: string;
  apiToken: string;
  subBaseUrl: string;
  defaultInboundIds: number[];
}

function getXuiConfig(): XuiConfig {
  const rawBaseUrl = process.env.XUI_BASE_URL?.trim();
  const apiToken = process.env.XUI_API_TOKEN?.trim();

  if (!rawBaseUrl || !apiToken) {
    throw new XuiApiError(
      "3X-UI is not configured. Set XUI_BASE_URL and XUI_API_TOKEN.",
      500
    );
  }

  const baseUrl = rawBaseUrl.replace(/\/+$/, "");
  const rawSubBase = process.env.XUI_SUB_BASE_URL?.trim();
  const subBaseUrl = rawSubBase ? rawSubBase.replace(/\/+$/, "") : "";

  const rawInbounds = process.env.XUI_DEFAULT_INBOUND_IDS?.trim() || "1";
  const defaultInboundIds = rawInbounds
    .split(",")
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((id) => Number.isFinite(id) && id > 0);

  return {
    baseUrl,
    apiToken,
    subBaseUrl,
    defaultInboundIds: defaultInboundIds.length > 0 ? defaultInboundIds : [1],
  };
}

interface XuiEnvelope<T> {
  success?: boolean;
  msg?: string;
  obj?: T;
}

async function xuiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const { baseUrl, apiToken } = getXuiConfig();
  const url = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${apiToken}`,
        ...(options.headers || {}),
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    const message =
      error instanceof Error && error.name === "TimeoutError"
        ? "3X-UI panel request timed out after 10 seconds."
        : "Unable to reach 3X-UI panel.";
    throw new XuiApiError(message, 504);
  }

  let body: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  if (!response.ok) {
    const detail =
      typeof body === "object" && body !== null && "msg" in body
        ? String((body as { msg: unknown }).msg)
        : `3X-UI returned HTTP ${response.status}`;
    throw new XuiApiError(detail, response.status);
  }

  if (typeof body === "object" && body !== null && "success" in body) {
    const envelope = body as XuiEnvelope<T>;
    if (envelope.success === false) {
      throw new XuiApiError(
        envelope.msg || "3X-UI operation failed.",
        400
      );
    }
    return (envelope.obj ?? envelope) as T;
  }

  return body as T;
}

export interface CreateXuiClientInput {
  clientEmail: string;
  /** 0 = unlimited */
  gbLimit: number;
  durationDays: number;
  deviceLimit: number;
  inboundIds?: number[];
}

export interface CreateXuiClientResult {
  uuid: string;
  subId: string;
  vlessLink: string;
  subscriptionUrl: string;
  expiresAt: number;
}

function extractVlessLink(subLinksPayload: unknown): string {
  if (typeof subLinksPayload === "string") {
    return subLinksPayload.trim();
  }
  if (Array.isArray(subLinksPayload)) {
    const first = subLinksPayload.find(
      (item): item is string =>
        typeof item === "string" && item.trim().length > 0
    );
    return first ? first.trim() : "";
  }
  if (typeof subLinksPayload === "object" && subLinksPayload !== null) {
    const obj = subLinksPayload as Record<string, unknown>;
    if (Array.isArray(obj.links)) {
      return extractVlessLink(obj.links);
    }
    if (typeof obj.vlessLink === "string") {
      return obj.vlessLink.trim();
    }
    if (typeof obj.link === "string") {
      return obj.link.trim();
    }
  }
  return "";
}

export async function createXuiClient(
  input: CreateXuiClientInput
): Promise<CreateXuiClientResult> {
  const config = getXuiConfig();
  const uuid = crypto.randomUUID();
  const subId = crypto.randomBytes(8).toString("hex");
  const totalBytes =
    input.gbLimit > 0 ? Math.round(input.gbLimit * BYTES_PER_GB) : 0;
  const expiryMs = Date.now() + input.durationDays * MS_PER_DAY;
  const inboundIds =
    input.inboundIds && input.inboundIds.length > 0
      ? input.inboundIds
      : config.defaultInboundIds;

  await xuiFetch<unknown>("/panel/api/clients/add", {
    method: "POST",
    body: JSON.stringify({
      client: {
        email: input.clientEmail,
        id: uuid,
        flow: "xtls-rprx-vision",
        limitIp: input.deviceLimit,
        totalGB: totalBytes,
        expiryTime: expiryMs,
        enable: true,
        subId,
      },
      inboundIds,
    }),
  });

  let vlessLink = "";
  try {
    const subLinks = await xuiFetch<unknown>(
      `/panel/api/clients/subLinks/${encodeURIComponent(subId)}`,
      { method: "GET" }
    );
    vlessLink = extractVlessLink(subLinks);
  } catch {
    // Non-fatal if subLinks endpoint is unavailable; subscriptionUrl still works
    vlessLink = "";
  }

  const subscriptionUrl = config.subBaseUrl
    ? `${config.subBaseUrl}/${subId}`
    : `${config.baseUrl}/sub/${subId}`;

  return {
    uuid,
    subId,
    vlessLink,
    subscriptionUrl,
    expiresAt: expiryMs,
  };
}

export interface XuiClientTraffic {
  enabled: boolean;
  upBytes: number;
  downBytes: number;
  usedBytes: number;
  totalBytes: number;
  usedGB: number;
  totalGB: number;
  remainingGB: number | null;
  usagePercent: number;
  expiryTime: number;
  isExpired: boolean;
}

interface RawClientTraffic {
  inboundId?: number;
  enable?: boolean;
  up?: number;
  down?: number;
  total?: number;
  expiryTime?: number;
}

export async function getXuiClientTraffic(
  clientEmail: string
): Promise<XuiClientTraffic> {
  const raw = await xuiFetch<RawClientTraffic | RawClientTraffic[]>(
    `/panel/api/inbounds/getClientTraffics/${encodeURIComponent(clientEmail)}`,
    { method: "GET" }
  );

  const items: RawClientTraffic[] = Array.isArray(raw)
    ? raw
    : raw
    ? [raw]
    : [];

  const upBytes = items.reduce(
    (sum, entry) => sum + (typeof entry.up === "number" ? entry.up : 0),
    0
  );
  const downBytes = items.reduce(
    (sum, entry) => sum + (typeof entry.down === "number" ? entry.down : 0),
    0
  );
  const usedBytes = upBytes + downBytes;

  const first = items[0] ?? {};
  const totalBytes = typeof first.total === "number" ? first.total : 0;
  const expiryTime =
    typeof first.expiryTime === "number" ? first.expiryTime : 0;
  const enabled =
    items.length > 0 ? items.some((entry) => entry.enable !== false) : true;

  const usedGB = Number((usedBytes / BYTES_PER_GB).toFixed(2));
  const totalGB =
    totalBytes > 0 ? Number((totalBytes / BYTES_PER_GB).toFixed(2)) : 0;
  const remainingGB =
    totalBytes > 0
      ? Number((Math.max(0, totalBytes - usedBytes) / BYTES_PER_GB).toFixed(2))
      : null;
  const usagePercent =
    totalBytes > 0
      ? Math.min(100, Number(((usedBytes / totalBytes) * 100).toFixed(1)))
      : 0;
  const isExpired = expiryTime > 0 && expiryTime < Date.now();

  return {
    enabled,
    upBytes,
    downBytes,
    usedBytes,
    totalBytes,
    usedGB,
    totalGB,
    remainingGB,
    usagePercent,
    expiryTime,
    isExpired,
  };
}

export interface UpdateXuiClientInput {
  /** Total quota in bytes (0 = unlimited) */
  totalGB?: number;
  /** Expiry timestamp in Unix ms */
  expiryTime?: number;
  enable?: boolean;
  limitIp?: number;
}

export async function updateXuiClient(
  clientEmail: string,
  updates: UpdateXuiClientInput
): Promise<void> {
  const currentRaw = await xuiFetch<Record<string, unknown>>(
    `/panel/api/clients/get/${encodeURIComponent(clientEmail)}`,
    { method: "GET" }
  );

  const currentClient =
    typeof currentRaw.client === "object" && currentRaw.client !== null
      ? (currentRaw.client as Record<string, unknown>)
      : currentRaw;

  const mergedClient = {
    ...currentClient,
    email: clientEmail,
    ...(updates.totalGB !== undefined ? { totalGB: updates.totalGB } : {}),
    ...(updates.expiryTime !== undefined
      ? { expiryTime: updates.expiryTime }
      : {}),
    ...(updates.enable !== undefined ? { enable: updates.enable } : {}),
    ...(updates.limitIp !== undefined ? { limitIp: updates.limitIp } : {}),
  };

  await xuiFetch<unknown>(
    `/panel/api/clients/update/${encodeURIComponent(clientEmail)}`,
    {
      method: "POST",
      body: JSON.stringify({
        client: mergedClient,
      }),
    }
  );
}

export async function resetXuiClientTraffic(
  clientEmail: string
): Promise<void> {
  try {
    await xuiFetch<unknown>(
      `/panel/api/clients/resetTraffic/${encodeURIComponent(clientEmail)}`,
      { method: "POST" }
    );
    return;
  } catch (err) {
    if (err instanceof XuiApiError && err.status !== 404) {
      throw err;
    }
  }

  // Fallback to inbound-scoped reset endpoint in 3X-UI v3
  const trafficRaw = await xuiFetch<RawClientTraffic | RawClientTraffic[]>(
    `/panel/api/inbounds/getClientTraffics/${encodeURIComponent(clientEmail)}`,
    { method: "GET" }
  );
  const item = Array.isArray(trafficRaw) ? trafficRaw[0] : trafficRaw;
  const inboundId = item?.inboundId ?? getXuiConfig().defaultInboundIds[0];

  await xuiFetch<unknown>(
    `/panel/api/inbounds/${inboundId}/resetClientTraffic/${encodeURIComponent(
      clientEmail
    )}`,
    { method: "POST" }
  );
}
