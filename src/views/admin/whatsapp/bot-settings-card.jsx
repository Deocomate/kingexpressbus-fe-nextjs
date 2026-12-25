"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminCard } from "@/components/admin/admin-card";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminGet, adminUpdate, getErrorMessage } from "@/services/admin-api";
import { cn } from "@/utils/cn";

const PATH = "/admin/whatsapp/settings";
const KEY = ["admin-whatsapp-settings"];
const MODES = [
  { value: "off", label: "Tắt", hint: "Chỉ lưu tin nhắn, bot không trả lời ai." },
  { value: "test", label: "Chạy thử", hint: "Bot chỉ trả lời các số bạn nhập." },
  { value: "on", label: "Bật", hint: "Bot trả lời mọi khách nhắn tới." },
];

export function BotSettingsCard() {
  const queryClient = useQueryClient();
  const { data, isError } = useQuery({ queryKey: KEY, queryFn: () => adminGet(PATH) });
  const [numbers, setNumbers] = useState(null);
  const [confirmOn, setConfirmOn] = useState(false);
  const testNumbers = numbers ?? data?.test_numbers ?? "";

  const save = useMutation({
    mutationFn: (mode) => adminUpdate(PATH, { mode, test_numbers: testNumbers }),
    onSuccess: (next) => {
      queryClient.setQueryData(KEY, next);
      setNumbers(null);
      toast.success("Đã lưu");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Không lưu được.")),
  });

  if (isError) {
    return (
      <AdminCard>
        <p className="text-sm text-admin-danger">Không tải được cài đặt bot.</p>
      </AdminCard>
    );
  }
  if (!data) return null;

  const current = MODES.find((m) => m.value === data.mode);
  const numbersChanged = testNumbers !== data.test_numbers;

  return (
    <AdminCard bodyClassName="space-y-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div
          role="group"
          aria-label="Chế độ bot"
          className="inline-flex rounded-admin-md border border-admin-border-strong p-0.5"
        >
          {MODES.map((mode) => (
            <Button
              key={mode.value}
              type="button"
              size="sm"
              variant={mode.value === data.mode ? "default" : "ghost"}
              aria-pressed={mode.value === data.mode}
              disabled={save.isPending}
              onClick={() => {
                if (mode.value === data.mode) return;
                if (mode.value === "on") setConfirmOn(true);
                else save.mutate(mode.value);
              }}
            >
              {mode.label}
            </Button>
          ))}
        </div>
        <p className="text-sm text-admin-muted">{current?.hint}</p>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          {!data.whatsapp_ready ? (
            <Badge variant="warning">Chưa có khóa WhatsApp</Badge>
          ) : null}
          {!data.model_ready ? (
            <Badge variant="warning">Chưa có khóa OpenRouter</Badge>
          ) : null}
          <span
            className={cn(
              "text-xs tabular-nums text-admin-muted",
              data.spent_today_usd >= data.daily_budget_usd && "text-admin-danger",
            )}
            title={`Mô hình: ${data.model}`}
          >
            Phí AI hôm nay: ${data.spent_today_usd.toFixed(3)} / ${data.daily_budget_usd}
          </span>
        </div>
      </div>
      {data.mode !== "on" ? (
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-60 flex-1">
            <Label htmlFor="wa-test-numbers">Số chạy thử</Label>
            <Input
              id="wa-test-numbers"
              className="mt-1"
              value={testNumbers}
              onChange={(e) => setNumbers(e.target.value)}
              placeholder="VD: +84 912 345 678, +84 987 654 321"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={!numbersChanged || save.isPending}
            onClick={() => save.mutate(data.mode)}
          >
            Lưu số
          </Button>
        </div>
      ) : null}
      <ConfirmDialog
        open={confirmOn}
        onOpenChange={setConfirmOn}
        title="Bật bot cho mọi khách?"
        description="Bot sẽ tự trả lời tất cả khách nhắn tới số WhatsApp này. Bạn có thể tắt bất cứ lúc nào."
        confirmLabel="Bật bot"
        destructive={false}
        onConfirm={() => save.mutateAsync("on").catch(() => {})}
      />
    </AdminCard>
  );
}
