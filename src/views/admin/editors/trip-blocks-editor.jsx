"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  adminCreate,
  adminDelete,
  adminGet,
  getErrorMessage,
} from "@/services/admin-api";
import { DatePicker } from "@/components/admin/date-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useConfirmDialog } from "@/components/admin/confirm-dialog";
import { formatIsoDate } from "@/utils/client-format";

const BLOCK_TYPES = [
  { value: "off_day", label: "Nghỉ ngày" },
  { value: "sold_out", label: "Hết chỗ" },
];

function formatRange({ start_date: start, end_date: end }) {
  return start === end
    ? formatIsoDate(start)
    : `${formatIsoDate(start)} → ${formatIsoDate(end)}`;
}

/**
 * Closed dates of one trip or, with `tripId` null, of every trip at once.
 * A trip's list also shows the all-trip blocks, read-only, so nobody wonders
 * why it is closed.
 */
export function TripBlocksEditor({ tripId, open, onOpenChange }) {
  const allTrips = tripId == null;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [blockType, setBlockType] = useState(allTrips ? "sold_out" : "off_day");
  const [note, setNote] = useState("");
  const { confirm, dialog } = useConfirmDialog();

  async function reload() {
    setLoading(true);
    try {
      const base = "/admin/trip-blocks?page=1&page_size=100";
      const lists = await Promise.all([
        adminGet(`${base}&all_trips=true`),
        allTrips ? { items: [] } : adminGet(`${base}&trip_id=${tripId}`),
      ]);
      setItems(
        lists
          .flatMap((res) => res.items)
          .sort((a, b) => b.start_date.localeCompare(a.start_date)),
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Không tải được chặn lịch."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tripId]);

  function handleAdd() {
    if (!startDate || !endDate) {
      toast.error("Chọn khoảng ngày.");
      return;
    }
    if (endDate < startDate) {
      toast.error("Đến ngày phải từ ngày bắt đầu trở đi.");
      return;
    }
    if (!allTrips) {
      save();
      return;
    }
    confirm({
      title: "Chặn tất cả chuyến?",
      description: `${formatRange({ start_date: startDate, end_date: endDate })}: khách không đặt được chuyến nào của mọi tuyến. Vé đã đặt vẫn giữ nguyên.`,
      onConfirm: save,
    });
  }

  async function save() {
    try {
      await adminCreate("/admin/trip-blocks", {
        trip_id: tripId,
        start_date: startDate,
        end_date: endDate,
        block_type: blockType,
        note: note || null,
      });
      setStartDate("");
      setEndDate("");
      setNote("");
      toast.success("Đã thêm chặn lịch");
      reload();
    } catch (err) {
      toast.error(
        getErrorMessage(err, "Không thể thêm — kiểm tra khoảng ngày."),
      );
    }
  }

  function handleRemove(item) {
    confirm({
      title: "Xóa chặn lịch này?",
      description: allTrips
        ? `${formatRange(item)}: mọi chuyến mở bán lại, trừ chuyến có chặn lịch riêng.`
        : undefined,
      onConfirm: async () => {
        await adminDelete(`/admin/trip-blocks/${item.id}`);
        toast.success("Đã xóa");
        reload();
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>
            {allTrips ? "Chặn lịch tất cả chuyến" : "Chặn lịch chuyến"}
          </DialogTitle>
          {allTrips ? (
            <DialogDescription>
              Áp dụng cho mọi chuyến của mọi tuyến, dùng cho ngày lễ lớn. Vé đã
              đặt không bị ảnh hưởng.
            </DialogDescription>
          ) : null}
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="space-y-3 rounded-admin-md border border-admin-border bg-admin-surface-hover p-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="mb-1 text-[0.65rem] font-medium uppercase tracking-wide text-admin-muted">
                  Từ ngày
                </p>
                <DatePicker value={startDate} onChange={setStartDate} />
              </div>
              <div>
                <p className="mb-1 text-[0.65rem] font-medium uppercase tracking-wide text-admin-muted">
                  Đến ngày
                </p>
                <DatePicker value={endDate} onChange={setEndDate} />
              </div>
            </div>
            <Select value={blockType} onValueChange={setBlockType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BLOCK_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú (tùy chọn)"
            />
            <Button type="button" size="sm" onClick={handleAdd}>
              <Plus className="size-3.5" />
              Thêm chặn lịch
            </Button>
          </div>

          {loading ? (
            <p className="text-sm text-admin-muted">Đang tải…</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-admin-muted">Chưa có chặn lịch nào.</p>
          ) : (
            <ul className="space-y-2">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between rounded-admin-md border border-admin-border px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium text-admin-ink">
                      {formatRange(item)}
                    </p>
                    <p className="text-xs text-admin-muted">
                      {!allTrips && item.trip_id == null ? "Tất cả chuyến — " : ""}
                      {BLOCK_TYPES.find((t) => t.value === item.block_type)
                        ?.label}
                      {item.note ? ` — ${item.note}` : ""}
                    </p>
                  </div>
                  {allTrips || item.trip_id != null ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      aria-label="Xóa chặn lịch"
                      onClick={() => handleRemove(item)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </DialogBody>
        {dialog}
      </DialogContent>
    </Dialog>
  );
}
