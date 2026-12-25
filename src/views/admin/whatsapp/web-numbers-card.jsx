"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminCard } from "@/components/admin/admin-card";
import { adminGet, adminUpdate, getErrorMessage } from "@/services/admin-api";
import { ADMIN_ROUTES } from "@/services/admin-routes";
import { cn } from "@/utils/cn";

const KEY = ["admin-web-profiles"];

const NUMBERS = [
  { field: "whatsapp", label: "WhatsApp 1" },
  { field: "whatsapp_2", label: "WhatsApp 2 (when busy)" },
];

const STATUSES = [
  { value: "online", label: "Online", dot: "bg-green-600" },
  { value: "offline", label: "Offline", dot: "border-2 border-gray-500 bg-white" },
  { value: "hidden", label: "Ẩn" },
];

/**
 * Online / offline / hidden for each WhatsApp number customers see on the
 * website. `showEditLink` is off on the page where the numbers are edited.
 */
export function WebNumbersCard({ showEditLink = true }) {
  const queryClient = useQueryClient();
  const { data, isError } = useQuery({
    queryKey: KEY,
    queryFn: () => adminGet("/admin/web-profiles"),
  });
  const profile = data?.find((p) => p.is_default) ?? data?.[0];

  const save = useMutation({
    mutationFn: ({ field, status }) =>
      adminUpdate(`/admin/web-profiles/${profile.id}`, { [`${field}_status`]: status }),
    onSuccess: (next) => {
      queryClient.setQueryData(KEY, (list) =>
        list?.map((p) => (p.id === next.id ? next : p)),
      );
      toast.success("Đã lưu. Web cập nhật sau khoảng 1 phút.");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Không lưu được.")),
  });

  if (isError) {
    return (
      <AdminCard>
        <p className="text-sm text-admin-danger">Không tải được số WhatsApp trên web.</p>
      </AdminCard>
    );
  }
  if (!profile) return null;

  return (
    <AdminCard
      title="Số WhatsApp trên web"
      description="Offline: khách vẫn thấy và nhắn được. Ẩn: số không hiện trên web."
      actions={
        showEditLink ? (
          <Link
            href={ADMIN_ROUTES.website}
            className="text-sm font-medium text-admin-ink underline underline-offset-4"
          >
            Đổi số
          </Link>
        ) : null
      }
      bodyClassName="grid gap-x-8 gap-y-5 lg:grid-cols-2"
    >
      {NUMBERS.map(({ field, label }) => {
        const number = profile[field];
        const current =
          save.isPending && save.variables.field === field
            ? save.variables.status
            : profile[`${field}_status`];
        return (
          <div key={field} className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-admin-muted">{label}</p>
              <p className="font-semibold tabular-nums text-admin-ink">
                {number || "Chưa có số"}
              </p>
            </div>
            <div
              role="group"
              aria-label={`Trạng thái ${label}`}
              className="inline-flex rounded-admin-sm border border-admin-border bg-admin-bg p-1"
            >
              {STATUSES.map((status) => {
                const active = !!number && current === status.value;
                return (
                  <button
                    key={status.value}
                    type="button"
                    aria-pressed={active}
                    disabled={!number || save.isPending}
                    onClick={() => {
                      if (!active) save.mutate({ field, status: status.value });
                    }}
                    className={cn(
                      "inline-flex h-9 items-center gap-2 rounded-admin-sm px-3 text-sm font-medium text-admin-muted transition-colors",
                      active
                        ? "bg-admin-surface text-admin-ink shadow-xs ring-1 ring-admin-border"
                        : "enabled:hover:text-admin-ink",
                      !number && "opacity-50",
                    )}
                  >
                    {status.dot ? (
                      <span
                        aria-hidden="true"
                        className={cn("size-2.5 rounded-full", status.dot)}
                      />
                    ) : null}
                    {status.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </AdminCard>
  );
}
