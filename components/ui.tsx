"use client";

import type { HTMLAttributes, ReactNode } from "react";

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function Card(
  props: HTMLAttributes<HTMLDivElement> & { children: ReactNode }
) {
  return (
    <div
      {...props}
      className={cx(
        "rounded-2xl border border-zinc-200/70 bg-white/80 shadow-sm backdrop-blur",
        "dark:border-zinc-800/70 dark:bg-zinc-950/60",
        props.className
      )}
    />
  );
}

export function Button(props: {
  children: ReactNode;
  type?: "button" | "submit" | "reset";
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  className?: string;
  title?: string;
}) {
  const variant = props.variant ?? "secondary";
  const size = props.size ?? "md";

  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60";
  const sizes =
    size === "sm" ? "h-9 px-3 text-sm" : "h-11 px-4 text-sm";

  const variants =
    variant === "primary"
      ? "bg-zinc-900 text-white shadow-sm hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
      : variant === "danger"
        ? "bg-rose-600 text-white shadow-sm hover:bg-rose-500 dark:bg-rose-600 dark:hover:bg-rose-500"
        : variant === "ghost"
          ? "bg-transparent text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
          : "bg-white text-zinc-900 shadow-sm ring-1 ring-inset ring-zinc-200 hover:bg-zinc-50 dark:bg-zinc-950 dark:text-zinc-100 dark:ring-zinc-800 dark:hover:bg-zinc-900";

  return (
    <button
      type={props.type ?? "button"}
      onClick={props.onClick}
      disabled={props.disabled}
      title={props.title}
      className={cx(base, sizes, variants, props.className)}
    >
      {props.children}
    </button>
  );
}

export function Badge(props: { children: ReactNode; tone?: "neutral" | "good" | "active" }) {
  const tone = props.tone ?? "neutral";
  const tones =
    tone === "good"
      ? "border-emerald-200/70 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
      : tone === "active"
        ? "border-sky-200/70 bg-sky-50 text-sky-800 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-200"
        : "border-zinc-200/70 bg-zinc-50 text-zinc-700 dark:border-zinc-800/70 dark:bg-zinc-900/40 dark:text-zinc-200";

  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-[12px] font-medium leading-none",
        tones
      )}
    >
      {props.children}
    </span>
  );
}

export function Field(props: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {props.label}
        </span>
        {props.hint ? (
          <span className="text-xs text-zinc-500 dark:text-zinc-400">{props.hint}</span>
        ) : null}
      </div>
      <div className="mt-2">{props.children}</div>
    </label>
  );
}

export function Input(
  props: React.InputHTMLAttributes<HTMLInputElement> & { className?: string }
) {
  return (
    <input
      {...props}
      className={cx(
        "h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 shadow-sm outline-none placeholder:text-zinc-400 focus:border-zinc-300 focus:ring-4 focus:ring-zinc-900/10",
        "dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-700 dark:focus:ring-white/10",
        props.className
      )}
    />
  );
}

export function Textarea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { className?: string }
) {
  return (
    <textarea
      {...props}
      className={cx(
        "min-h-[92px] w-full resize-none rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none placeholder:text-zinc-400 focus:border-zinc-300 focus:ring-4 focus:ring-zinc-900/10",
        "dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-700 dark:focus:ring-white/10",
        props.className
      )}
    />
  );
}

export function Select(
  props: React.SelectHTMLAttributes<HTMLSelectElement> & { className?: string }
) {
  return (
    <select
      {...props}
      className={cx(
        "h-11 w-full appearance-none rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 shadow-sm outline-none focus:border-zinc-300 focus:ring-4 focus:ring-zinc-900/10",
        "dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-700 dark:focus:ring-white/10",
        props.className
      )}
    />
  );
}

export function Switch(props: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => props.onChange(!props.checked)}
      className="flex w-full items-center justify-between gap-4 rounded-xl border border-zinc-200/70 bg-white/70 px-3 py-3 text-left shadow-sm transition hover:bg-white dark:border-zinc-800/70 dark:bg-zinc-950/50 dark:hover:bg-zinc-950"
    >
      <div>
        <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {props.label}
        </div>
        {props.description ? (
          <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {props.description}
          </div>
        ) : null}
      </div>
      <span
        aria-hidden
        className={cx(
          "relative inline-flex h-6 w-11 items-center rounded-full transition",
          props.checked
            ? "bg-zinc-900 dark:bg-white"
            : "bg-zinc-200 dark:bg-zinc-800"
        )}
      >
        <span
          className={cx(
            "inline-block h-5 w-5 translate-x-0 rounded-full bg-white shadow-sm transition",
            props.checked ? "translate-x-5 bg-white dark:bg-zinc-900" : "translate-x-1"
          )}
        />
      </span>
    </button>
  );
}

export function Modal(props: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
}) {
  if (!props.open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm"
        onClick={props.onClose}
      />
      <div className="absolute inset-x-0 bottom-0 mx-auto w-full max-w-md p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="overflow-hidden rounded-3xl border border-zinc-200/70 bg-white shadow-xl dark:border-zinc-800/70 dark:bg-zinc-950">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-200/70 px-4 py-4 dark:border-zinc-800/70">
            <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {props.title}
            </div>
            <button
              type="button"
              onClick={props.onClose}
              className="rounded-xl px-2 py-1 text-sm font-medium text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
              aria-label="Close"
            >
              Close
            </button>
          </div>

          <div className="max-h-[72vh] overflow-auto px-4 py-4">
            {props.children}
          </div>

          {props.footer ? (
            <div className="border-t border-zinc-200/70 px-4 py-4 dark:border-zinc-800/70">
              {props.footer}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
