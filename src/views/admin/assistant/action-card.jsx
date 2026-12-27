"use client";

import { TriangleAlert, Undo2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useActionStep } from "@/views/admin/assistant/use-assistant";

const STATUS = {
  pending: { label: "Chờ xác nhận", variant: "warning" },
  expired: { label: "Hết hạn, chưa làm", variant: "secondary" },
  applied: { label: "Đã làm", variant: "success" },
  cancelled: { label: "Đã huỷ, chưa làm", variant: "secondary" },
  replaced: { label: "Thay bằng yêu cầu mới", variant: "secondary" },
  undone: { label: "Đã hoàn tác", variant: "secondary" },
};

export function ActionStatus({ status }) {
  const { label, variant } = STATUS[status] ?? STATUS.expired;
  return (
    <Badge variant={variant} className="shrink-0">
      {label}
    </Badge>
  );
}

export function UndoButton({ id }) {
  const step = useActionStep();
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={step.isPending}
      onClick={() => step.mutate({ id, step: "undo" })}
    >
      <Undo2 />
      Hoàn tác
    </Button>
  );
}

export function InfoRows({ rows, more, moreLabel }) {
  if (!rows.length) return null;
  return (
    <dl className="divide-y divide-admin-border text-sm">
      {rows.map((row, i) => (
        <div
          key={`${row.label}-${i}`}
          className="flex flex-wrap justify-between gap-x-4 py-1.5"
        >
          <dt className="text-admin-muted">{row.label}</dt>
          <dd className="font-medium tabular-nums text-admin-ink">
            {row.value}
          </dd>
        </div>
      ))}
      {more ? (
        <p className="py-1.5 text-admin-muted">
          và {more} {moreLabel}
        </p>
      ) : null}
    </dl>
  );
}

export function ActionCard({ action }) {
  const step = useActionStep();
  const { card, status } = action;
  return (
    <section
      aria-label={action.summary}
      className="space-y-3 rounded-admin-md border border-admin-border-strong bg-admin-surface p-3"
    >
      <div className="flex items-start justify-between gap-3">
        <h4 className="text-sm font-bold text-admin-ink">{card.title}</h4>
        <ActionStatus status={status} />
      </div>
      <div className="text-sm text-admin-ink">
        <p className="font-semibold tabular-nums">{card.when}</p>
        {card.scope ? <p className="text-admin-muted">{card.scope}</p> : null}
      </div>
      <InfoRows rows={card.rows} more={card.more} moreLabel="dòng khác" />
      {card.warnings.map((text) => (
        <p
          key={text}
          className="flex gap-2 rounded-admin-sm bg-admin-warn-soft px-2.5 py-2 text-xs text-admin-ink"
        >
          <TriangleAlert
            className="mt-px size-3.5 shrink-0 text-admin-warn"
            aria-hidden="true"
          />
          {text}
        </p>
      ))}
      {status === "pending" ? (
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            disabled={step.isPending}
            onClick={() => step.mutate({ id: action.id, step: "confirm" })}
          >
            Xác nhận
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={step.isPending}
            onClick={() => step.mutate({ id: action.id, step: "cancel" })}
          >
            Huỷ
          </Button>
        </div>
      ) : null}
      {status === "applied" ? <UndoButton id={action.id} /> : null}
    </section>
  );
}
