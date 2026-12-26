"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { AdminCard } from "@/components/admin/admin-card";
import { Button } from "@/components/ui/button";
import { useAiPrompt } from "@/views/admin/ai-prompt/use-ai-prompt";

const STEPS = [
  "Bấm Copy prompt, dán vào một đoạn chat AI mới rồi gửi. Mỗi ngày làm một lần, vì giá và ngày hết vé có thể đổi.",
  "Chụp màn hình đoạn chat với khách, dán ảnh vào đó. Cần thì ghi thêm một câu, ví dụ: “còn 2 cabin đơn”, “đã nhận tiền”.",
  "Đọc dòng Lưu ý, kiểm tra lại, rồi copy tin nhắn gửi cho khách.",
];

const timeFormat = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
});

export function CopyPromptCard() {
  const { data, isError, refetch } = useAiPrompt();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(data.prompt);
      setCopied(true);
      toast.success("Đã copy prompt");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Không thể sao chép.");
    }
  }

  return (
    <AdminCard bodyClassName="space-y-5">
      <ol className="list-decimal space-y-2 pl-5 text-sm text-admin-ink">
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" size="lg" onClick={copy} disabled={!data}>
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          Copy prompt
        </Button>
        {data ? (
          <p className="text-sm tabular-nums text-admin-muted">
            Dữ liệu lúc {timeFormat.format(new Date(data.generated_at))},{" "}
            {data.prompt.length.toLocaleString("vi-VN")} ký tự
          </p>
        ) : null}
        {isError && !data ? (
          <p className="text-sm text-admin-danger">
            Không tải được prompt.{" "}
            <button type="button" className="underline" onClick={() => refetch()}>
              Thử lại
            </button>
          </p>
        ) : null}
      </div>
      {data ? (
        <details className="rounded-admin-md border border-admin-border">
          <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-admin-ink">
            Xem nội dung prompt
          </summary>
          <pre className="max-h-[32rem] overflow-auto whitespace-pre-wrap break-words border-t border-admin-border p-4 font-mono text-xs text-admin-ink">
            {data.prompt}
          </pre>
        </details>
      ) : null}
    </AdminCard>
  );
}
