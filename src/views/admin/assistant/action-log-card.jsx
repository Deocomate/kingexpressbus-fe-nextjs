"use client";

import { AdminCard } from "@/components/admin/admin-card";
import { DataTablePagination } from "@/components/admin/data-table/data-table-pagination";
import { useAdminList } from "@/hooks/use-admin-list";
import {
  ActionStatus,
  UndoButton,
} from "@/views/admin/assistant/action-card";
import { ASSISTANT_PATH } from "@/views/admin/assistant/use-assistant";

const PAGE_SIZE = 15;
const timeFormat = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});

export function ActionLogCard() {
  const { query, page, setPage } = useAdminList(
    `${ASSISTANT_PATH}/actions`,
    PAGE_SIZE,
  );
  const items = query.data?.items ?? [];
  const total = query.data?.total ?? 0;

  return (
    <AdminCard
      title="Nhật ký thao tác"
      description="Hoàn tác trả dữ liệu về như trước, trừ khi có người đã sửa lại sau đó."
      bodyClassName="p-0"
    >
      {items.length ? (
        <ul className="divide-y divide-admin-border">
          {items.map((action) => (
            <li
              key={action.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3"
            >
              <div className="min-w-60 flex-1">
                <p className="text-sm text-admin-ink">{action.summary}</p>
                <p className="mt-0.5 text-xs tabular-nums text-admin-muted">
                  {timeFormat.format(new Date(action.created_at))}
                  {action.user_name ? `, ${action.user_name}` : ""}
                </p>
              </div>
              <ActionStatus status={action.status} />
              {action.status === "applied" ? (
                <UndoButton id={action.id} />
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="p-5 text-sm text-admin-muted">
          {query.isError
            ? "Không tải được nhật ký."
            : query.isLoading
              ? "Đang tải…"
              : "Trợ lý chưa thay đổi gì."}
        </p>
      )}
      {total > PAGE_SIZE ? (
        <div className="border-t border-admin-border px-5 py-3">
          <DataTablePagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            onPageChange={setPage}
          />
        </div>
      ) : null}
    </AdminCard>
  );
}
