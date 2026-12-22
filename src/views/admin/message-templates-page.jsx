"use client";

import { PageHeader } from "@/components/admin/page-header";
import { MessageTemplatesSection } from "@/views/admin/message-templates/message-templates-section";

export default function AdminMessageTemplatesPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Mẫu tin nhắn"
        description="Soạn sẵn tin nhắn hay dùng, bấm Copy rồi dán vào Zalo, WhatsApp…"
      />
      <MessageTemplatesSection />
    </div>
  );
}
