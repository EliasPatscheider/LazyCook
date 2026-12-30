import { invoke, isTauri } from "@tauri-apps/api/core";

export interface Summary {
  id: number;
  name: string;
  minutes: number;
  cuisine: string;
  favorite: boolean;
}
export interface Recipe extends Summary {
  ingredients: string;
  steps: string;
  first_use: number[];
}

export function lines(text: string) {
  return text.split("\n").map(line => line.trim()).filter(Boolean);
}
export interface Page {
  rows: Summary[];
  total: number;
  favorites: number;
  count: number;
}

export async function request<T>(op: string, args: Record<string, unknown> = {}): Promise<T> {
  const request = { op, ...args };
  if (isTauri()) return invoke<T>("recipes", { request });
  // Only the Vite preview uses HTTP. Native builds work offline.
  const response = await fetch("/__recipes", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request)
  });
  if (!response.ok) throw Error("Preview backend unavailable");
  const result = await response.json();
  if ("Err" in result) throw result.Err;
  return result.Ok;
}

export async function initialize() {
  const version = await request<number>("status");
  const legacy = version === 0 && isTauri() ? localStorage.getItem("lazycook.recipes.v1") : null;
  await request("init", { legacy });
}
