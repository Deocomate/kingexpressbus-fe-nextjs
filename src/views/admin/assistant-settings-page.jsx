"use client";

import { PageHeader } from "@/components/admin/page-header";
import { ActionLogCard } from "@/views/admin/assistant/action-log-card";
import { OpenRouterCard } from "@/views/admin/assistant/openrouter-card";

export default function AdminAssistantSettingsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Cài đặt trợ lý"
        description="Kết nối OpenRouter cho trợ lý vận hành và xem lại mọi thay đổi trợ lý đã làm."
      />
      <OpenRouterCard />
      <ActionLogCard />
    </div>
  );
}
