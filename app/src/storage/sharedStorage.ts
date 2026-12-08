import type { RouletteNumber } from "../core/roulette";

const supabaseUrl = "https://hspjxwyyyxcuneksuudt.supabase.co";
const supabaseKey = "sb_publishable_pe9BMGuDN6XpS8XVS0oXYQ_OaUjpbjp";
const requestTimeoutMs = 8_000;

export class SharedRequestError extends Error {
  constructor(
    readonly kind: "network" | "timeout" | "http" | "response",
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

export function isSharedServiceUnavailable(error: unknown): boolean {
  return error instanceof SharedRequestError && (
    error.kind === "network" || error.kind === "timeout" ||
    (error.kind === "http" && error.status !== undefined && error.status >= 500 && error.status < 600)
  );
}

export interface SharedSession {
  id: string;
  name: string;
  numbers: RouletteNumber[];
  uploader: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransferSession {
  id: string;
  numbers: RouletteNumber[];
  uploader: string;
  createdAt: string;
}

interface SharedSessionRow {
  id: string;
  name: string;
  numbers: number[];
  uploader: string;
  created_at: string;
  updated_at: string;
}

interface TransferSessionRow {
  id: string;
  numbers: number[];
  uploader: string;
  created_at: string;
}

async function rpc<T>(functionName: string, body: Record<string, unknown>, timeoutMs?: number): Promise<T> {
  const controller = new AbortController();
  const timer = timeoutMs === undefined ? undefined : setTimeout(() => controller.abort(), timeoutMs);
  let status: number | undefined;
  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/${functionName}`, {
      body: JSON.stringify(body),
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        "Content-Type": "application/json",
      },
      method: "POST",
      signal: controller.signal,
    });
    status = response.status;
    const text = await response.text();
    if (!response.ok) {
      throw new SharedRequestError("http", text || `Supabase request failed: ${status}`, status);
    }
    return (text ? JSON.parse(text) : undefined) as T;
  } catch (error) {
    if (error instanceof SharedRequestError) throw error;
    // HTTP rejections remain rejections even if reading their body fails.
    if (status !== undefined && status >= 400) {
      throw new SharedRequestError("http", `Supabase request failed: ${status}`, status);
    }
    if (controller.signal.aborted) throw new SharedRequestError("timeout", "Supabase request timed out");
    if (error instanceof TypeError) throw new SharedRequestError("network", "Failed to fetch");
    if (error instanceof SyntaxError) throw new SharedRequestError("response", "Invalid Supabase response", status);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function normalizeRow(row: SharedSessionRow): SharedSession {
  return {
    id: row.id,
    name: row.name,
    numbers: normalizeNumbers(row.numbers),
    uploader: row.uploader,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function normalizeTransferRow(row: TransferSessionRow): TransferSession {
  return {
    id: row.id,
    numbers: normalizeNumbers(row.numbers),
    uploader: row.uploader,
    createdAt: row.created_at,
  };
}

function normalizeNumbers(values: readonly number[]): RouletteNumber[] {
  return values.filter((value): value is RouletteNumber => Number.isInteger(value) && value >= 0 && value <= 36);
}

export async function checkSharedAccess(username: string, password: string): Promise<boolean> {
  const result = await rpc<unknown>("londoner_check_access", {
    p_password: password,
    p_username: username,
  }, requestTimeoutMs);
  if (typeof result !== "boolean") throw new SharedRequestError("response", "Invalid login response", 200);
  return result;
}

export async function checkSharedLoginAvailability(): Promise<void> {
  // A successful response with empty credentials confirms the login endpoint is reachable.
  await checkSharedAccess("", "");
}

export async function listSharedSessions(username: string, password: string): Promise<SharedSession[]> {
  const rows = await rpc<SharedSessionRow[]>("londoner_list_sessions", {
    p_password: password,
    p_username: username,
  }, requestTimeoutMs);
  return rows.map(normalizeRow);
}

export async function upsertSharedSession(input: {
  id?: string;
  name: string;
  numbers: readonly RouletteNumber[];
  password: string;
  updatedAt: string;
  username: string;
}): Promise<string> {
  return rpc<string>("londoner_upsert_session", {
    p_id: input.id ?? null,
    p_name: input.name,
    p_numbers: input.numbers,
    p_password: input.password,
    p_updated_at: input.updatedAt,
    p_username: input.username,
  });
}

export async function deleteSharedSession(username: string, password: string, id: string): Promise<void> {
  await rpc<null>("londoner_delete_session", {
    p_id: id,
    p_password: password,
    p_username: username,
  });
}

export async function deleteTransferSession(username: string, password: string, id: string): Promise<void> {
  await rpc<null>("londoner_delete_transfer_buffer", {
    p_id: id,
    p_password: password,
    p_username: username,
  });
}

export async function listTransferSessions(username: string, password: string): Promise<TransferSession[]> {
  const rows = await rpc<TransferSessionRow[]>("londoner_list_transfer_buffer", {
    p_password: password,
    p_username: username,
  });
  return rows.map(normalizeTransferRow);
}

export async function uploadTransferSession(input: {
  numbers: readonly RouletteNumber[];
  password: string;
  username: string;
}): Promise<string> {
  return rpc<string>("londoner_upload_transfer_buffer", {
    p_numbers: input.numbers,
    p_password: input.password,
    p_username: input.username,
  });
}
