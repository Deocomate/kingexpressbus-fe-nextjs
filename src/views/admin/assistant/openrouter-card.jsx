"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminCard } from "@/components/admin/admin-card";
import { SearchableSelect } from "@/components/admin/searchable-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  adminCreate,
  adminGet,
  adminUpdate,
  getErrorMessage,
} from "@/services/admin-api";
import { cn } from "@/utils/cn";
import {
  ASSISTANT_PATH,
  CHAT_KEY,
  SETTINGS_KEY,
} from "@/views/admin/assistant/use-assistant";

const CONFIRM_MODES = [
  { value: "smart", label: "Hỏi khi đổi giá hoặc khoá diện rộng" },
  { value: "always", label: "Luôn hỏi trước khi làm" },
  { value: "never", label: "Tự làm luôn, không hỏi" },
];

const price = (value) => `$${value.toLocaleString("en-US", { maximumFractionDigits: 3 })}`;

function modelOptions(models, current, emptyLabel) {
  const options = models.map((m) => ({
    value: m.id,
    label: `${m.name} (${price(m.input_usd)} vào, ${price(m.output_usd)} ra)`,
  }));
  // Still shown when OpenRouter has dropped it or the list did not load.
  if (current && !models.some((m) => m.id === current)) {
    options.unshift({ value: current, label: current });
  }
  return [{ value: "", label: emptyLabel }, ...options];
}

export function OpenRouterCard() {
  const { data, isError } = useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: () => adminGet(`${ASSISTANT_PATH}/settings`),
  });
  if (!data) {
    return (
      <AdminCard title="OpenRouter">
        <p className="text-sm text-admin-muted">
          {isError ? "Không tải được cài đặt." : "Đang tải…"}
        </p>
      </AdminCard>
    );
  }
  return <SettingsForm data={data} />;
}

function SettingsForm({ data }) {
  const queryClient = useQueryClient();
  const saved = {
    model: data.model,
    fallback_model: data.fallback_model,
    daily_budget_usd: String(data.daily_budget_usd),
    confirm_mode: data.confirm_mode,
  };
  // Only edited fields, so a background refresh never overwrites typing.
  const [edits, setEdits] = useState({});
  const [apiKey, setApiKey] = useState("");
  const [result, setResult] = useState(null);
  const form = { ...saved, ...edits };
  const changed =
    apiKey.trim() !== "" || Object.keys(edits).some((k) => edits[k] !== saved[k]);

  const { data: models = [], isError: modelsFailed } = useQuery({
    queryKey: ["admin-assistant-models"],
    queryFn: () => adminGet(`${ASSISTANT_PATH}/models`),
    staleTime: 60 * 60_000,
  });

  function set(field, value) {
    setEdits((prev) => ({ ...prev, [field]: value }));
    setResult(null);
  }

  const save = useMutation({
    mutationFn: (extra) =>
      adminUpdate(`${ASSISTANT_PATH}/settings`, {
        ...form,
        daily_budget_usd: Number(form.daily_budget_usd.replace(",", ".")) || 0,
        ...(apiKey.trim() ? { api_key: apiKey.trim() } : {}),
        ...extra,
      }),
    onSuccess: (next) => {
      queryClient.setQueryData(SETTINGS_KEY, next);
      queryClient.invalidateQueries({ queryKey: CHAT_KEY });
      setEdits({});
      setApiKey("");
      toast.success("Đã lưu");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Không lưu được.")),
  });

  const test = useMutation({
    mutationFn: () =>
      adminCreate(`${ASSISTANT_PATH}/settings/test`, {
        api_key: apiKey.trim() || null,
        model: form.model,
      }),
    onSuccess: setResult,
    onError: (err) => toast.error(getErrorMessage(err, "Không thử được.")),
  });

  const keyPlaceholder = {
    saved: `Đang dùng khóa đã lưu, đuôi ${data.key_hint}`,
    env: `Đang dùng khóa của máy chủ, đuôi ${data.key_hint}`,
    none: "sk-or-v1-…",
  }[data.key_source];

  return (
    <AdminCard
      title="OpenRouter"
      description={`Đã dùng hôm nay: $${data.spent_today_usd.toFixed(4)} / $${data.daily_budget_usd}`}
      actions={
        data.key_source === "none" ? (
          <Badge variant="warning">Chưa có khóa</Badge>
        ) : (
          <Badge variant="success">Đã có khóa</Badge>
        )
      }
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({});
        }}
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <Label htmlFor="assistant-key">Khóa API</Label>
            <Input
              id="assistant-key"
              type="password"
              autoComplete="new-password"
              className="mt-1"
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value);
                setResult(null);
              }}
              placeholder={keyPlaceholder}
            />
            <p className="mt-1 text-xs text-admin-muted">
              Tạo khóa tại{" "}
              <a
                href="https://openrouter.ai/settings/keys"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                openrouter.ai/settings/keys
              </a>
              . Khóa được mã hóa khi lưu và không hiện lại.
              {data.key_source === "saved" ? (
                <>
                  {" "}
                  <button
                    type="button"
                    className="underline"
                    disabled={save.isPending}
                    onClick={() => save.mutate({ api_key: "" })}
                  >
                    Xóa khóa đã lưu
                  </button>
                </>
              ) : null}
            </p>
          </div>
          <div>
            <Label>Model</Label>
            <div className="mt-1">
              <SearchableSelect
                label="Model"
                value={form.model}
                onChange={(v) => set("model", v)}
                options={modelOptions(
                  models,
                  form.model,
                  `Mặc định (${data.default_model})`,
                )}
              />
            </div>
            <p className="mt-1 text-xs text-admin-muted">
              {modelsFailed
                ? "Không tải được danh sách model từ OpenRouter."
                : "Giá cho 1 triệu token, rẻ nhất ở trên. Claude, GPT và Gemini thường bị chặn ở Việt Nam."}
            </p>
          </div>
          <div>
            <Label>Model dự phòng</Label>
            <div className="mt-1">
              <SearchableSelect
                label="Model dự phòng"
                value={form.fallback_model}
                onChange={(v) => set("fallback_model", v)}
                options={modelOptions(
                  models,
                  form.fallback_model,
                  form.model ? "Không dùng" : "Mặc định của máy chủ",
                )}
              />
            </div>
            <p className="mt-1 text-xs text-admin-muted">
              Dùng khi model chính bị lỗi hoặc quá tải.
            </p>
          </div>
          <div>
            <Label htmlFor="assistant-budget">Ngân sách mỗi ngày (USD)</Label>
            <Input
              id="assistant-budget"
              inputMode="decimal"
              className="mt-1"
              value={form.daily_budget_usd}
              onChange={(e) => set("daily_budget_usd", e.target.value)}
            />
            <p className="mt-1 text-xs text-admin-muted">
              Hết ngân sách thì trợ lý dừng tới hôm sau.
            </p>
          </div>
          <div>
            <Label htmlFor="assistant-confirm">Hỏi trước khi làm</Label>
            <Select
              value={form.confirm_mode}
              onValueChange={(v) => set("confirm_mode", v)}
            >
              <SelectTrigger id="assistant-confirm" className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONFIRM_MODES.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="mt-1 text-xs text-admin-muted">
              Khoá diện rộng: tất cả chuyến, trên 30 chuyến hoặc trên 7 ngày.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!changed || save.isPending}>
            Lưu
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={test.isPending}
            onClick={() => test.mutate()}
          >
            {test.isPending ? "Đang thử…" : "Thử kết nối"}
          </Button>
          {result ? (
            <p
              role="status"
              className={cn(
                "text-sm",
                result.ok ? "text-admin-success" : "text-admin-danger",
              )}
            >
              {result.message}
              {result.ok ? ` ${result.model}, ${result.seconds} giây.` : ""}
            </p>
          ) : null}
        </div>
      </form>
    </AdminCard>
  );
}
