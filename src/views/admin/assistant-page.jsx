"use client";

import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { ADMIN_ROUTES } from "@/services/admin-routes";
import { AssistantChat } from "@/views/admin/assistant/assistant-chat";
import { NewSessionButton } from "@/views/admin/assistant/assistant-panel";

export default function AdminAssistantPage() {
  return (
    <div className="flex h-[calc(100dvh-6rem)] min-h-[28rem] flex-col md:h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-8rem)]">
      <PageHeader
        title="Trợ lý vận hành"
        actions={
          <>
            <NewSessionButton variant="outline" />
            <Button asChild size="sm" variant="outline">
              <Link href={ADMIN_ROUTES.assistantSettings}>
                <SlidersHorizontal />
                Cài đặt
              </Link>
            </Button>
          </>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-admin-lg border border-admin-border bg-admin-surface shadow-xs">
        <AssistantChat columnClassName="mx-auto w-full max-w-3xl" />
      </div>
    </div>
  );
}
