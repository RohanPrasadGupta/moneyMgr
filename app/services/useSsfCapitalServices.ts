import { useQuery, UseQueryResult } from "@tanstack/react-query";
import type { SsfCapitalRecord, SsfCapitalSummary } from "../types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL_STOCK_CAPITAL;
const SSF_BASE = `${API_BASE}/ssf-capital`;

type SsfListResponse = {
  success?: boolean;
  data?: SsfCapitalRecord[];
  count?: number;
  totalAmount?: number;
  totalMonthsPaid?: number;
  message?: string;
};

type SsfSummaryResponse = {
  success?: boolean;
  data?: SsfCapitalSummary;
  message?: string;
};

type SsfItemResponse = {
  success?: boolean;
  data?: SsfCapitalRecord;
  message?: string;
};

async function parseJson<T>(res: Response): Promise<T> {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = json as { message?: string };
    throw new Error(err.message || "Request failed");
  }
  return json as T;
}

export const ssfCapitalQueryKey = ["ssfCapitalInvestments"] as const;
export const ssfCapitalSummaryQueryKey = ["ssfCapitalSummary"] as const;

export async function fetchAllSsf(params: Record<string, string> = {}): Promise<SsfListResponse> {
  const q = new URLSearchParams(params).toString();
  const res = await fetch(`${SSF_BASE}${q ? `?${q}` : ""}`);
  return parseJson(res);
}

export async function fetchSsfSummary(params: Record<string, string> = {}): Promise<SsfSummaryResponse> {
  const q = new URLSearchParams(params).toString();
  const res = await fetch(`${SSF_BASE}/summary/total${q ? `?${q}` : ""}`);
  return parseJson(res);
}

export async function fetchSsfById(id: string): Promise<SsfCapitalRecord> {
  const res = await fetch(`${SSF_BASE}/${id}`);
  const json = await parseJson<SsfItemResponse>(res);
  if (!json.data) throw new Error("SSF record not found");
  return json.data;
}

export async function createSsf(body: {
  amount: number;
  monthsPaid: number;
  dateAdded: string;
  paidDate: string;
  currency?: string;
  notes?: string;
}): Promise<SsfCapitalRecord> {
  const res = await fetch(SSF_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await parseJson<SsfItemResponse>(res);
  if (!json.data) throw new Error(json.message || "Failed to create SSF record");
  return json.data;
}

export async function updateSsf(
  id: string,
  body: Partial<{
    amount: number;
    monthsPaid: number;
    dateAdded: string;
    paidDate: string;
    currency: string;
    notes: string;
  }>
): Promise<SsfCapitalRecord> {
  const res = await fetch(`${SSF_BASE}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await parseJson<SsfItemResponse>(res);
  if (!json.data) throw new Error(json.message || "Failed to update SSF record");
  return json.data;
}

export async function deleteSsf(id: string): Promise<void> {
  const res = await fetch(`${SSF_BASE}/${id}`, { method: "DELETE" });
  await parseJson(res);
}

export const useSsfCapitalQuery = (): UseQueryResult<SsfListResponse, Error> =>
  useQuery({
    queryKey: ssfCapitalQueryKey,
    queryFn: () => fetchAllSsf(),
  });

export const useSsfCapitalSummaryQuery = (): UseQueryResult<SsfSummaryResponse, Error> =>
  useQuery({
    queryKey: ssfCapitalSummaryQueryKey,
    queryFn: () => fetchSsfSummary(),
  });
