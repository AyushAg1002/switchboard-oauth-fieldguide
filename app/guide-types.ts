import { isGuide as matchesGuideSchema } from "../core/sharing.mjs";

export type Step = {
  title: string;
  body: string;
  owner: string;
  sourceIds?: string[];
  url?: string;
};
export type Evidence = {
  id: string;
  title: string;
  url: string;
  detail?: string;
  status: "Documented" | "Tested" | "Unverified";
};
export type ClientMode = "managed" | "own";
export type Guide = {
  id: string;
  name: string;
  domain: string;
  mode: "live" | "reviewed";
  asOf: string;
  routeLabel: string;
  summary: string;
  difficulty: string;
  effort: string;
  wait: string;
  next: Step;
  steps: Step[];
  blockers: { title: string; body: string; sourceIds?: string[] }[];
  artifact?: { title: string; text: string };
  evidence: Evidence[];
  openQuestions: string[];
  lookup?: {
    query: string;
    clientMode: ClientMode;
    availableClientModes: ClientMode[];
  };
};
export type Example = {
  id: string;
  name: string;
  domain: string;
  description: string;
  category: string;
  options: { id: string; label: string }[];
  defaultOption: string;
};

export function isGuide(value: unknown): value is Guide {
  return matchesGuideSchema(value);
}
export function httpsLink(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
