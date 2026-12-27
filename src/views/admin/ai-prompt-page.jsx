"use client";

import { PageHeader } from "@/components/admin/page-header";
import { CopyPromptCard } from "@/views/admin/ai-prompt/copy-prompt-card";
import { HouseRulesCard } from "@/views/admin/ai-prompt/house-rules-card";

export default function AdminAiPromptPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Thư viện prompt"
        description="Copy prompt, dán vào ChatGPT, Claude hoặc Gemini kèm ảnh chụp đoạn chat để có câu trả lời tiếng Anh."
      />
      <CopyPromptCard />
      <HouseRulesCard />
    </div>
  );
}
