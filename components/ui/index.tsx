"use client";

import { useId, useRef } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost";
type ButtonSize = "small" | "medium" | "large";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = "secondary",
  size = "medium",
  loading = false,
  className = "",
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`ui-button ui-button--${variant} ui-button--${size} ${className}`}
    >
      {loading && <span className="button-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Badge({
  children,
  tone = "neutral",
  ariaLabel,
}: {
  children: React.ReactNode;
  tone?: "green" | "amber" | "red" | "grey" | "blue" | "neutral";
  ariaLabel?: string;
}) {
  return (
    <span
      className={`ui-badge ui-badge--${tone}`}
      aria-label={ariaLabel}
      role={ariaLabel ? "status" : undefined}
    >
      {children}
    </span>
  );
}

export function Chip({
  children,
  dashed = false,
}: {
  children: React.ReactNode;
  dashed?: boolean;
}) {
  return <span className={`ui-chip${dashed ? " ui-chip--dashed" : ""}`}>{children}</span>;
}

export function Card({ children, className = "", ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section {...props} className={`ui-card ${className}`}>
      {children}
    </section>
  );
}

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: TabItem[];
  active: string;
  onChange: (id: string) => void;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectRelative = (index: number, direction: number) => {
    const next = (index + direction + tabs.length) % tabs.length;
    refs.current[next]?.focus();
    onChange(tabs[next].id);
  };
  return (
    <div className="ui-tabs" role="tablist" aria-label="Brief sections">
      {tabs.map((tab, index) => (
        <button
          key={tab.id}
          ref={(element) => {
            refs.current[index] = element;
          }}
          id={`tab-${tab.id}`}
          role="tab"
          type="button"
          aria-selected={active === tab.id}
          aria-controls={`panel-${tab.id}`}
          tabIndex={active === tab.id ? 0 : -1}
          className="ui-tab"
          onClick={() => onChange(tab.id)}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") {
              event.preventDefault();
              selectRelative(index, 1);
            } else if (event.key === "ArrowLeft") {
              event.preventDefault();
              selectRelative(index, -1);
            } else if (event.key === "Home") {
              event.preventDefault();
              selectRelative(-1, 1);
            } else if (event.key === "End") {
              event.preventDefault();
              selectRelative(0, -1);
            }
          }}
        >
          {tab.label}
          <span className="tab-count">{tab.count ?? 0}</span>
        </button>
      ))}
    </div>
  );
}

export function Tooltip({ label, children }: { label: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <span className="tooltip-wrap">
      <span tabIndex={0} aria-describedby={id} className="tooltip-trigger">
        {children}
      </span>
      <span id={id} role="tooltip" className="tooltip-content">
        {label}
      </span>
    </span>
  );
}

export function Alert({
  children,
  tone = "info",
}: {
  children: React.ReactNode;
  tone?: "info" | "warning" | "error";
}) {
  const symbol = tone === "error" ? "!" : tone === "warning" ? "?" : "i";
  return (
    <div className={`ui-alert ui-alert--${tone}`} role={tone === "error" ? "alert" : "status"}>
      <span className="alert-symbol" aria-hidden="true">
        {symbol}
      </span>
      <div>{children}</div>
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`ui-skeleton ${className}`} />;
}

export function Toast({
  message,
  actionLabel,
  onAction,
  onDismiss,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="ui-toast" role="status" aria-live="polite">
      <span>{message}</span>
      {actionLabel && onAction && (
        <button type="button" className="toast-action" onClick={onAction}>
          {actionLabel}
        </button>
      )}
      <button
        type="button"
        className="toast-close"
        aria-label="Dismiss notification"
        onClick={onDismiss}
      >
        ×
      </button>
    </div>
  );
}

export function ProgressRing({ value, total }: { value: number; total: number }) {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const progress = total ? Math.min(value / total, 1) : 0;
  return (
    <div
      className="progress-ring"
      role="img"
      aria-label={`${value} of ${total} decisions confirmed`}
    >
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <circle className="ring-track" cx="36" cy="36" r={radius} />
        <circle
          className="ring-value"
          cx="36"
          cy="36"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
        />
      </svg>
      <strong>{value}</strong>
    </div>
  );
}
