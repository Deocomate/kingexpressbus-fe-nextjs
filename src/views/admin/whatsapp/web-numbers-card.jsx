"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminCard } from "@/components/admin/admin-card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { adminGet, adminUpdate, getErrorMessage } from "@/services/admin-api";
import { ADMIN_ROUTES } from "@/services/admin-routes";

const KEY = ["admin-web-profiles"];

/** WhatsApp numbers customers see on the website; the second one is switchable. */
export function WebNumbersCard() {
  const queryClient = useQueryClient();
  const { data, isError } = useQuery({
    queryKey: KEY,
    queryFn: () => adminGet("/admin/web-profiles"),
  });
  const profile = data?.find((p) => p.is_default) ?? data?.[0];

  const toggle = useMutation({
    mutationFn: (enabled) =>
      adminUpdate(`/admin/web-profiles/${profile.id}`, { whatsapp_2_enabled: enabled }),
    onSuccess: (next) => {
      queryClient.setQueryData(KEY, (list) =>
        list?.map((p) => (p.id === next.id ? next : p)),
      );
      toast.success(
        next.whatsapp_2_enabled
          ? "Đã bật WhatsApp 2. Web cập nhật sau khoảng 1 phút."
          : "Đã tắt WhatsApp 2. Web cập nhật sau khoảng 1 phút.",
      );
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

  const enabled = toggle.isPending ? toggle.variables : profile.whatsapp_2_enabled;

  return (
    <AdminCard
      title="Số WhatsApp trên web"
      description="Bật số 2 khi văn phòng ít người trực. Tắt thì khách chỉ thấy số 1."
      actions={
        <Link
          href={ADMIN_ROUTES.website}
          className="text-sm font-medium text-admin-ink underline underline-offset-4"
        >
          Đổi số
        </Link>
      }
      bodyClassName="grid gap-x-8 gap-y-4 sm:grid-cols-2"
    >
      <div>
        <p className="text-sm text-admin-muted">WhatsApp 1</p>
        <p className="font-semibold tabular-nums text-admin-ink">
          {profile.whatsapp || "Chưa có số"}
        </p>
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-start">
        <div>
          <Label htmlFor="web-whatsapp-2" className="font-normal text-admin-muted">
            WhatsApp 2 (when busy)
          </Label>
          <p className="font-semibold tabular-nums text-admin-ink">
            {profile.whatsapp_2 || "Chưa có số"}
          </p>
        </div>
        <Switch
          id="web-whatsapp-2"
          checked={enabled && !!profile.whatsapp_2}
          disabled={toggle.isPending || !profile.whatsapp_2}
          onCheckedChange={(next) => toggle.mutate(next)}
        />
      </div>
    </AdminCard>
  );
}
