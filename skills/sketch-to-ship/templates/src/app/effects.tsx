// The effects port: client-side effects that never reach /api. The product
// implements them for real; the demo passes an implementation that shows a
// toast saying what would happen. Keep this interface small. Anything that is
// an HTTP call to our own API goes through the contract and MSW, not here.
import { createContext, useContext, type ReactNode } from "react";

export interface Effects {
  /** Full-page navigation away from the app: OAuth, third-party installs, checkout. */
  redirect(url: string, purpose: string): void;
  /** A new tab or window, for example docs or a third-party dashboard. */
  openWindow(url: string, purpose: string): void;
  copy(text: string, label: string): Promise<void>;
  email(to: string, subject: string): void;
  download(url: string, filename: string): void;
}

export const browserEffects: Effects = {
  redirect(url) {
    window.location.assign(url);
  },
  openWindow(url) {
    window.open(url, "_blank", "noopener,noreferrer");
  },
  async copy(text) {
    await navigator.clipboard.writeText(text);
  },
  email(to, subject) {
    window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}`;
  },
  download(url, filename) {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
  },
};

const EffectsContext = createContext<Effects>(browserEffects);

export function EffectsProvider(props: { effects: Effects; children: ReactNode }) {
  return <EffectsContext.Provider value={props.effects}>{props.children}</EffectsContext.Provider>;
}

export function useEffects(): Effects {
  return useContext(EffectsContext);
}
