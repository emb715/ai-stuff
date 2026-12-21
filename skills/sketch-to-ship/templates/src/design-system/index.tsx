// Stand-in for your design system package. Replace this file with imports
// from the real package. Apps use only its components and tokens; a missing
// component is added here first, never built inside a feature.
//
// Components style themselves with token classes (ds-*) defined by the
// package's CSS. No raw colours appear in apps: lint bans hex literals.
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import "./tokens.css";

export function Button(props: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
  type?: "button" | "submit";
  pressed?: boolean;
}) {
  return (
    <button
      type={props.type ?? "button"}
      className={`ds-button ds-button--${props.variant ?? "secondary"}`}
      onClick={props.onClick}
      disabled={props.disabled}
      aria-pressed={props.pressed}
    >
      {props.children}
    </button>
  );
}

export function TextField(props: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  errors?: string[];
}) {
  const errorId = `${props.name}-errors`;
  return (
    <label className="ds-field">
      <span className="ds-field__label">{props.label}</span>
      <input
        className="ds-field__input"
        name={props.name}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        aria-invalid={props.errors?.length ? true : undefined}
        aria-describedby={props.errors?.length ? errorId : undefined}
      />
      {props.errors?.length ? (
        <span id={errorId} className="ds-field__error">
          {props.errors.join(" ")}
        </span>
      ) : null}
    </label>
  );
}

export function Select<T extends string>(props: {
  label: string;
  value: T | "";
  options: readonly { value: T | ""; label: string }[];
  onChange: (value: T | "") => void;
}) {
  return (
    <label className="ds-field">
      <span className="ds-field__label">{props.label}</span>
      <select
        className="ds-field__input"
        value={props.value}
        onChange={(event) => props.onChange(event.target.value as T | "")}
      >
        {props.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Card(props: { children: ReactNode }) {
  return (
    <div className="ds-card" data-card>
      {props.children}
    </div>
  );
}

/** Long text that must stay inside its box: truncates with a title tooltip. */
export function Truncate(props: { children: string; mono?: boolean }) {
  return (
    <span className={props.mono ? "ds-truncate ds-mono" : "ds-truncate"} title={props.children}>
      {props.children}
    </span>
  );
}

export function Skeleton(props: { width?: "sm" | "md" | "lg" | "full"; lines?: number }) {
  return (
    <span aria-hidden="true" className="ds-skeleton-group">
      {Array.from({ length: props.lines ?? 1 }, (_, index) => (
        <span key={index} className={`ds-skeleton ds-skeleton--${props.width ?? "md"}`} />
      ))}
    </span>
  );
}

export function EmptyState(props: { title: string; body?: string; action?: ReactNode }) {
  return (
    <section className="ds-state ds-state--empty">
      <h2>{props.title}</h2>
      {props.body ? <p>{props.body}</p> : null}
      {props.action}
    </section>
  );
}

export type StateKind = "error" | "not-found" | "forbidden" | "signed-out" | "offline";

const stateCopy: Record<StateKind, { title: string; body: string }> = {
  error: { title: "Something went wrong", body: "Try again in a moment." },
  "not-found": { title: "Not found", body: "It may have been deleted or moved." },
  forbidden: { title: "You don't have access", body: "Ask an admin for access." },
  "signed-out": { title: "You're signed out", body: "Sign in to continue." },
  offline: { title: "Can't reach the server", body: "Check your connection and try again." },
};

export function StatePanel(props: { kind: StateKind; onRetry?: () => void }) {
  const copy = stateCopy[props.kind];
  return (
    <section className={`ds-state ds-state--${props.kind}`} role="alert">
      <h2>{copy.title}</h2>
      <p>{copy.body}</p>
      {props.onRetry ? <Button onClick={props.onRetry}>Try again</Button> : null}
    </section>
  );
}

export function Dialog(props: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!props.open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") props.onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [props.open, props.onClose]);
  if (!props.open) return null;
  return (
    <div className="ds-dialog-backdrop">
      <div role="dialog" aria-modal="true" aria-label={props.title} className="ds-dialog">
        <h2>{props.title}</h2>
        {props.children}
      </div>
    </div>
  );
}

export function Badge(props: { children: ReactNode; tone?: "neutral" | "warning" }) {
  return <span className={`ds-badge ds-badge--${props.tone ?? "neutral"}`}>{props.children}</span>;
}

// ---- Toasts --------------------------------------------------------------

type Toast = { id: number; text: string };
let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export function toast(text: string, ms = 5000): void {
  const id = nextId++;
  toasts = [...toasts, { id, text }];
  emit();
  setTimeout(() => {
    toasts = toasts.filter((item) => item.id !== id);
    emit();
  }, ms);
}

export function Toaster() {
  const items = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => toasts,
  );
  return (
    <div className="ds-toaster" role="status" aria-live="polite">
      {items.map((item) => (
        <div key={item.id} className="ds-toast">
          {item.text}
        </div>
      ))}
    </div>
  );
}

/** Small hook used by screens that debounce search input. */
export function useDebounced<T>(value: T, ms = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}
