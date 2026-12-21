// The scenario registry: three axes, set by URL or by the demo toolbar.
//
//   ?data=empty&net=items.list:5xx&as=viewer
//
// Each axis takes a comma-separated list. A bare value applies to every
// endpoint; `endpointId:value` applies to one endpoint and wins over the bare
// value. Scenarios persist for the tab in sessionStorage. The URL wins over
// storage, and storage survives hot reload.
import type { Role } from "../contract";
import { seedNames, type SeedName } from "./seeds";

export const networkScenarios = [
  "ok",
  "loading", // never resolves
  "slow", // 3 s
  "5xx",
  "unreachable",
  "not-found",
  "write-fails", // reads work; writes fail after the optimistic update
] as const;
export type NetworkScenario = (typeof networkScenarios)[number];

export const personas = ["signed-out", "viewer", "member", "admin"] as const satisfies readonly (
  | "signed-out"
  | Role
)[];
export type Persona = (typeof personas)[number];

export const axes = {
  data: { param: "data", values: seedNames, fallback: "default" },
  net: { param: "net", values: networkScenarios, fallback: "ok" },
  as: { param: "as", values: personas, fallback: "member" },
} as const;

export type Axis = keyof typeof axes;
export type ScenarioValue = { data: SeedName; net: NetworkScenario; as: Persona };

/** Raw per-axis setting: global value plus per-endpoint overrides. */
type AxisSetting = { global?: string; byEndpoint: Record<string, string> };
type Settings = Record<Axis, AxisSetting>;

const STORAGE_KEY = "demo.scenario";

function parseAxis(raw: string | null): AxisSetting {
  const setting: AxisSetting = { byEndpoint: {} };
  for (const part of (raw ?? "").split(",").map((item) => item.trim()).filter(Boolean)) {
    const colon = part.lastIndexOf(":");
    if (colon === -1) setting.global = part;
    else setting.byEndpoint[part.slice(0, colon)] = part.slice(colon + 1);
  }
  return setting;
}

function formatAxis(setting: AxisSetting): string {
  const parts = setting.global ? [setting.global] : [];
  for (const [endpointId, value] of Object.entries(setting.byEndpoint)) parts.push(`${endpointId}:${value}`);
  return parts.join(",");
}

function readSettings(): Settings {
  const url = new URLSearchParams(window.location.search);
  const fromUrl = (Object.keys(axes) as Axis[]).some((axis) => url.has(axes[axis].param));
  const source = fromUrl ? url : new URLSearchParams(sessionStorage.getItem(STORAGE_KEY) ?? "");
  const settings = {
    data: parseAxis(source.get("data")),
    net: parseAxis(source.get("net")),
    as: parseAxis(source.get("as")),
  };
  if (fromUrl) sessionStorage.setItem(STORAGE_KEY, toSearch(settings));
  return settings;
}

function toSearch(settings: Settings): string {
  const search = new URLSearchParams();
  for (const axis of Object.keys(axes) as Axis[]) {
    const text = formatAxis(settings[axis]);
    if (text) search.set(axes[axis].param, text);
  }
  return search.toString();
}

function valid<A extends Axis>(axis: A, value: string | undefined): ScenarioValue[A] | undefined {
  return (axes[axis].values as readonly string[]).includes(value ?? "")
    ? (value as ScenarioValue[A])
    : undefined;
}

let settings: Settings | undefined;

/** The resolved scenario for one endpoint. */
export function scenarioFor(endpointId: string): ScenarioValue {
  settings ??= readSettings();
  const resolve = <A extends Axis>(axis: A): ScenarioValue[A] =>
    valid(axis, settings![axis].byEndpoint[endpointId]) ??
    valid(axis, settings![axis].global) ??
    (axes[axis].fallback as ScenarioValue[A]);
  return { data: resolve("data"), net: resolve("net"), as: resolve("as") };
}

/** The global value of each axis, for the toolbar. */
export function currentScenario(): ScenarioValue & { scoped: string } {
  settings ??= readSettings();
  const scoped = (Object.keys(axes) as Axis[])
    .flatMap((axis) =>
      Object.entries(settings![axis].byEndpoint).map(([id, value]) => `${axes[axis].param}=${id}:${value}`),
    )
    .join(" ");
  return { ...scenarioFor("*"), scoped };
}

/** Sets the global value of one axis and reloads, keeping the current route. */
export function setScenario(axis: Axis, value: string): void {
  settings ??= readSettings();
  settings[axis] = { global: value, byEndpoint: settings[axis].byEndpoint };
  const search = toSearch(settings);
  sessionStorage.setItem(STORAGE_KEY, search);
  const url = new URL(window.location.href);
  for (const name of Object.values(axes).map((item) => item.param)) url.searchParams.delete(name);
  for (const [key, val] of new URLSearchParams(search)) url.searchParams.set(key, val);
  window.location.assign(url);
}

export function clearScenario(): void {
  sessionStorage.removeItem(STORAGE_KEY);
}
