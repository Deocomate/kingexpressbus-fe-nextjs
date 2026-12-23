"use client";

import { useState } from "react";
import { CalendarOff } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { TripBlocksEditor } from "@/views/admin/editors/trip-blocks-editor";
import { TripsSection } from "@/views/admin/trips/trips-section";

export default function AdminTripsPage() {
  const [blockingAll, setBlockingAll] = useState(false);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Chuyến xe"
        description="Lịch chuyến, giá và chặn lịch"
        actions={
          <Button type="button" variant="outline" onClick={() => setBlockingAll(true)}>
            <CalendarOff className="size-4" />
            Chặn lịch tất cả chuyến
          </Button>
        }
      />
      <TripsSection />
      <TripBlocksEditor
        tripId={null}
        open={blockingAll}
        onOpenChange={setBlockingAll}
      />
    </div>
  );
}
