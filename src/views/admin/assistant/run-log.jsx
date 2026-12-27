"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  CircleAlert,
  CircleCheck,
  LoaderCircle,
} from "lucide-react";
import { cn } from "@/utils/cn";

const ICONS = {
  running: { Icon: LoaderCircle, className: "animate-spin text-admin-info" },
  done: { Icon: CircleCheck, className: "text-admin-success" },
  error: { Icon: CircleAlert, className: "text-admin-warn" },
};

function StatusIcon({ status }) {
  const { Icon, className } = ICONS[status] ?? ICONS.done;
  return (
    <Icon className={cn("size-4 shrink-0", className)} aria-hidden="true" />
  );
}

/** 2431 -> "2,4s" */
function seconds(ms) {
  return `${(Math.max(ms, 0) / 1000).toFixed(1).replace(".", ",")}s`;
}

function useNow(running) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(timer);
  }, [running]);
  return now;
}

/**
 * What the assistant does, live, in the manner of a deployment log: each step
 * with its state, its time and the lines it wrote.
 */
export function RunLog({ steps, running, startedAt, durationMs, latest }) {
  const now = useNow(running);
  const [openByUser, setOpenByUser] = useState(null);
  const open = openByUser ?? latest;
  const elapsed = running ? now - startedAt : durationMs;
  const current = steps.at(-1);
  const failed = !running && current?.status === "error";

  if (!steps.length && !running) return null;

  return (
    <div
      aria-live="off"
      className="overflow-hidden rounded-admin-md border border-admin-border bg-admin-surface"
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpenByUser(!open)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-admin-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-admin-ring"
      >
        <StatusIcon
          status={running ? "running" : failed ? "error" : "done"}
        />
        <span className="min-w-0 flex-1 truncate font-semibold text-admin-ink">
          {running
            ? (current?.label ?? "Đang gửi")
            : `${failed ? "Dừng" : "Xong"} sau ${steps.length} bước`}
        </span>
        <span className="tabular-nums text-admin-muted">
          {elapsed == null ? "" : seconds(elapsed)}
        </span>
        <ChevronRight
          className={cn(
            "size-4 shrink-0 text-admin-muted transition-transform",
            open && "rotate-90",
          )}
          aria-hidden="true"
        />
      </button>
      {open && steps.length ? (
        <ol className="border-t border-admin-border py-1">
          {steps.map((step) => (
            <StepRow
              key={step.id}
              step={step}
              live={running}
              elapsed={step.ms ?? (running ? elapsed - step.at : 0)}
            />
          ))}
        </ol>
      ) : null}
    </div>
  );
}

function StepRow({ step, live, elapsed }) {
  const [openByUser, setOpenByUser] = useState(null);
  // Everything is unfolded while it happens and folds up once it is over.
  const open = openByUser ?? live;
  const hasDetails = step.lines.length > 0 || Boolean(step.thinking);

  return (
    <li>
      <button
        type="button"
        aria-expanded={hasDetails ? open : undefined}
        disabled={!hasDetails}
        onClick={() => setOpenByUser(!open)}
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs enabled:hover:bg-admin-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-admin-ring"
      >
        <ChevronRight
          className={cn(
            "size-3.5 shrink-0 text-admin-muted transition-transform",
            open && "rotate-90",
            !hasDetails && "opacity-0",
          )}
          aria-hidden="true"
        />
        <StatusIcon status={live || step.ms != null ? step.status : "error"} />
        <span className="shrink-0 font-medium text-admin-ink">
          {step.label}
        </span>
        <span className="min-w-0 flex-1 truncate text-admin-muted">
          {step.note}
        </span>
        <span className="tabular-nums text-admin-muted">
          {seconds(elapsed)}
        </span>
      </button>
      {open && hasDetails ? (
        <div className="mx-3 mb-1.5 space-y-1.5 rounded-admin-sm bg-admin-surface-hover px-2.5 py-2">
          {step.thinking ? (
            <Thinking text={step.thinking} live={step.status === "running"} />
          ) : null}
          {step.lines.length ? (
            <ul className="space-y-1 font-mono text-[0.6875rem] leading-relaxed text-admin-ink">
              {step.lines.map((line, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="shrink-0 tabular-nums text-admin-muted">
                    {seconds(line.at)}
                  </span>
                  <span className="min-w-0 break-words">{line.text}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function Thinking({ text, live }) {
  const ref = useRef(null);
  useEffect(() => {
    if (live && ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [live, text]);
  return (
    <p
      ref={ref}
      className="max-h-40 overflow-y-auto whitespace-pre-line break-words text-xs text-admin-muted"
    >
      {text.trim()}
    </p>
  );
}
