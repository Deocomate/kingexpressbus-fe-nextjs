"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminCard } from "@/components/admin/admin-card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { adminUpdate, getErrorMessage } from "@/services/admin-api";
import {
  AI_PROMPT_KEY,
  AI_PROMPT_PATH,
  useAiPrompt,
} from "@/views/admin/ai-prompt/use-ai-prompt";

export function HouseRulesCard() {
  const queryClient = useQueryClient();
  const { data } = useAiPrompt();
  // null = not edited, so a background refresh never overwrites typing.
  const [draft, setDraft] = useState(null);

  const save = useMutation({
    mutationFn: (text) =>
      adminUpdate(`${AI_PROMPT_PATH}/house-rules`, { house_rules: text }),
    onSuccess: async (next, saved) => {
      await queryClient.cancelQueries({ queryKey: AI_PROMPT_KEY });
      queryClient.setQueryData(AI_PROMPT_KEY, next);
      setDraft((current) => (current === saved ? null : current));
      toast.success("Đã lưu. Hãy copy lại prompt để dùng quy định mới.");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Không lưu được.")),
  });

  if (!data) return null;
  const changed = draft !== null && draft !== data.house_rules;

  return (
    <AdminCard
      title="Quy định nhà xe"
      description="Phần này được đưa vào prompt. Giá, giờ chạy, điểm đón và ngày hết vé đã tự lấy từ hệ thống, không cần ghi ở đây."
      bodyClassName="space-y-3"
    >
      <Textarea
        aria-label="Quy định nhà xe"
        rows={20}
        maxLength={15000}
        value={draft ?? data.house_rules}
        onChange={(e) => setDraft(e.target.value)}
      />
      <div className="flex items-center gap-3">
        <Button
          type="button"
          disabled={!changed || save.isPending}
          onClick={() => save.mutate(draft)}
        >
          Lưu quy định
        </Button>
        {changed ? (
          <p className="text-sm text-admin-muted">
            Chưa lưu, prompt vẫn dùng quy định cũ.
          </p>
        ) : null}
      </div>
    </AdminCard>
  );
}
