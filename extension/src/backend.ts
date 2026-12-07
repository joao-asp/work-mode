import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { getPreferenceValues } from "@raycast/api";

const exec = promisify(execFile);

export type Mode = "work" | "leisure";

export type PendingApp = { name: string; bundleId: string; reason: string; canQuit: boolean };

type Totals = { todayMs: number; weekMs: number };
type Session = { start: number; end: number; durationMs: number };

export type History = Totals & { sessions: Session[] };

export type Status = Totals & {
  mode: Mode;
  label: string;
  issues: string[];
  pendingApps: PendingApp[];
  elapsedMs: number | null;
};

export type Preferences = {
  projectDirectory?: string;
  showTitle?: boolean;
};

export function projectDirectory(): string {
  return (
    getPreferenceValues<Preferences>().projectDirectory ||
    join(homedir(), "Documents", "ChatGPT", "Invenções", "work-mode")
  );
}

async function call(args: string[]): Promise<string> {
  const { stdout } = await exec(join(projectDirectory(), "work-mode"), args, { encoding: "utf8" });
  return stdout.trim();
}

export async function readStatus(): Promise<Status> {
  return JSON.parse(await call(["status", "--json"]));
}

export async function toggle(current: Mode): Promise<void> {
  await call(["--from", current]);
}

export function quitReviewed(bundleId: string): Promise<string> {
  return call(["quit-reviewed", bundleId]);
}

export async function readHistory(): Promise<History> {
  return JSON.parse(await call(["history", "--json", "--all"]));
}
