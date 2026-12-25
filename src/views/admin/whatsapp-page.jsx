"use client";

import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { BotSettingsCard } from "@/views/admin/whatsapp/bot-settings-card";
import { ChatInbox } from "@/views/admin/whatsapp/chat-inbox";

export default function AdminWhatsAppPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="WhatsApp"
        description="Bot trả lời khách tự động. Khi bạn trả lời, bot dừng ở hội thoại đó."
      />
      <BotSettingsCard />
      <Suspense>
        <ChatInbox />
      </Suspense>
    </div>
  );
}
