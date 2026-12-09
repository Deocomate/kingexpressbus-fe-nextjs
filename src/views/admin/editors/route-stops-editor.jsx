"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  adminCreate,
  adminDelete,
  adminGet,
  adminReorder,
  fetchPaginated,
  getErrorMessage,
} from "@/services/admin-api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ResourceSelect } from "@/components/admin/resource-select";
import { ReorderList } from "@/components/admin/reorder-list";
import { useConfirmDialog } from "@/components/admin/confirm-dialog";

function matchesColumn(item, column) {
  if (column === "pickup") {
    return item.stop_type === "pickup" || item.stop_type === "both";
  }
  return item.stop_type === "dropoff" || item.stop_type === "both";
}

function stopLabel(item) {
  return item.stop_name?.trim() || `#${item.stop_id}`;
}

function normalize(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase();
}

/** Every stop in the given provinces (the API caps page size at 100). */
async function fetchCandidateStops(provinceIds) {
  const all = [];
  for (const provinceId of provinceIds) {
    let page = 1;
    for (;;) {
      const res = await fetchPaginated("/admin/stops", {
        page,
        page_size: 100,
        extra: { province_id: provinceId },
      });
      all.push(...res.items);
      if (all.length === 0 || page * 100 >= res.total) break;
      page += 1;
    }
  }
  return all;
}

function NewStopForm({ defaultName, defaultProvinceId, onCreate, onCancel }) {
  const [name, setName] = useState(defaultName);
  const [address, setAddress] = useState("");
  const [provinceId, setProvinceId] = useState(defaultProvinceId ?? null);
  const [districtId, setDistrictId] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!name.trim() || !districtId) return;
    setSaving(true);
    try {
      await onCreate({
        district_id: districtId,
        name: name.trim(),
        address: address.trim() || name.trim(),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-2 rounded-admin-md border border-admin-border-strong bg-admin-surface p-3 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-admin-ink">Tạo điểm dừng mới</p>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Đóng"
          className="text-admin-muted-fg hover:text-admin-ink"
        >
          <X className="size-4" />
        </button>
      </div>
      <Input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Tên điểm dừng"
        className="h-9"
      />
      <Input
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        placeholder="Địa chỉ (bỏ trống = giống tên)"
        className="h-9"
      />
      <div className="grid grid-cols-2 gap-2">
        <ResourceSelect
          resourcePath="/admin/provinces"
          labelKey="name"
          value={provinceId}
          onChange={(value) => {
            setProvinceId(value);
            setDistrictId(null);
          }}
          placeholder="Tỉnh/Thành"
        />
        <ResourceSelect
          resourcePath="/admin/districts"
          labelKey="name"
          value={districtId}
          onChange={setDistrictId}
          placeholder="Quận/Huyện"
          disabled={!provinceId}
          extraParams={provinceId ? { province_id: provinceId } : undefined}
        />
      </div>
      <Button
        type="submit"
        size="sm"
        className="w-full"
        disabled={saving || !name.trim() || !districtId}
      >
        <Plus className="size-3.5" />
        Tạo và thêm vào tuyến
      </Button>
    </form>
  );
}

function StopPicker({
  candidates,
  defaultProvinceId,
  onPick,
  onCreate,
  onClose,
}) {
  const [query, setQuery] = useState("");
  const [pendingId, setPendingId] = useState(null);
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    const needle = normalize(query.trim());
    if (!needle) return candidates;
    return candidates.filter((stop) =>
      normalize(`${stop.name} ${stop.address ?? ""}`).includes(needle),
    );
  }, [candidates, query]);

  async function pick(stop) {
    setPendingId(stop.id);
    try {
      await onPick(stop);
    } finally {
      setPendingId(null);
    }
  }

  if (creating) {
    return (
      <NewStopForm
        defaultName={query.trim()}
        defaultProvinceId={defaultProvinceId}
        onCreate={onCreate}
        onCancel={() => setCreating(false)}
      />
    );
  }

  return (
    <div className="rounded-admin-md border border-admin-border-strong bg-admin-surface p-2 shadow-sm">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-admin-muted-fg" />
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm điểm dừng…"
          className="h-9 pl-8 pr-8"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute right-2 top-1/2 -translate-y-1/2 text-admin-muted-fg hover:text-admin-ink"
        >
          <X className="size-4" />
        </button>
      </div>
      <button
        type="button"
        onClick={() => setCreating(true)}
        className="mt-2 flex w-full items-center gap-2 rounded-admin-sm border border-dashed border-admin-primary px-2 py-1.5 text-left text-sm font-medium text-admin-primary hover:bg-admin-primary-soft"
      >
        <Plus className="size-4 shrink-0" />
        <span className="truncate">
          {query.trim()
            ? `Tạo điểm mới “${query.trim()}”`
            : "Tạo điểm dừng mới"}
        </span>
      </button>
      <ul className="mt-2 max-h-60 space-y-0.5 overflow-y-auto">
        {filtered.length === 0 ? (
          <li className="px-2 py-3 text-center text-sm text-admin-muted">
            {candidates.length === 0
              ? "Đã thêm hết điểm dừng của 2 tỉnh."
              : "Không tìm thấy điểm nào."}
          </li>
        ) : (
          filtered.map((stop) => (
            <li key={stop.id}>
              <button
                type="button"
                disabled={pendingId !== null}
                onClick={() => pick(stop)}
                className="flex w-full items-center gap-2 rounded-admin-sm px-2 py-1.5 text-left hover:bg-admin-surface-hover disabled:opacity-60"
              >
                <Plus className="size-4 shrink-0 text-admin-primary" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-admin-ink">
                    {stop.name}
                  </span>
                  {stop.address && stop.address !== stop.name ? (
                    <span className="block truncate text-xs text-admin-muted">
                      {stop.address}
                    </span>
                  ) : null}
                </span>
                {stop.district_name ? (
                  <span className="shrink-0 text-xs text-admin-muted-fg">
                    {stop.district_name}
                  </span>
                ) : null}
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

function StopColumn({
  title,
  stopType,
  items,
  routeId,
  candidates,
  defaultProvinceId,
  onAdded,
  onStopCreated,
  onRemove,
  onReorder,
}) {
  const [picking, setPicking] = useState(false);

  const available = useMemo(() => {
    const inColumn = new Set(items.map((item) => item.stop_id));
    return candidates.filter((stop) => !inColumn.has(stop.id));
  }, [candidates, items]);

  async function handleCreate(body) {
    try {
      const stop = await adminCreate("/admin/stops", body);
      onStopCreated(stop);
      await handleAdd(stop);
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể tạo điểm dừng."));
    }
  }

  async function handleAdd(stop) {
    try {
      await adminCreate(`/admin/routes/${routeId}/stops`, {
        stop_id: stop.id,
        stop_type: stopType,
      });
      toast.success(`Đã thêm ${stop.name}`);
      await onAdded();
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể thêm điểm dừng."));
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 rounded-admin-md border border-admin-border bg-admin-bg p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold text-admin-ink">
            {title}{" "}
            <span className="font-normal text-admin-muted">
              ({items.length})
            </span>
          </h3>
          <p className="text-xs text-admin-muted">
            Điểm dừng thuộc 2 tỉnh của tuyến
          </p>
        </div>
        {picking ? null : (
          <Button type="button" size="sm" onClick={() => setPicking(true)}>
            <Plus className="size-3.5" />
            Thêm điểm
          </Button>
        )}
      </div>

      {picking ? (
        <StopPicker
          candidates={available}
          defaultProvinceId={defaultProvinceId}
          onPick={handleAdd}
          onCreate={handleCreate}
          onClose={() => setPicking(false)}
        />
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-admin-md border border-dashed border-admin-border bg-admin-surface px-3 py-4 text-sm text-admin-muted">
          Chưa có điểm nào.
        </p>
      ) : (
        <ReorderList
          items={items}
          onOrderChange={onReorder}
          className="min-w-0"
          renderLabel={(item) => (
            <div className="flex flex-1 items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-medium">{stopLabel(item)}</p>
                {item.stop_address ? (
                  <p className="truncate text-xs text-admin-muted">
                    {item.stop_address}
                  </p>
                ) : null}
                {item.stop_type === "both" ? (
                  <p className="text-[0.65rem] uppercase tracking-wide text-admin-muted">
                    Đón &amp; trả
                  </p>
                ) : null}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 shrink-0"
                aria-label="Xóa điểm dừng"
                onClick={() => onRemove(item)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          )}
        />
      )}
    </div>
  );
}

export function RouteStopsEditor({
  routeId,
  routeName,
  provinceIds,
  open,
  onOpenChange,
}) {
  const [items, setItems] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  const { confirm, dialog } = useConfirmDialog();

  async function reload() {
    setItems(await adminGet(`/admin/routes/${routeId}/stops`));
  }

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      adminGet(`/admin/routes/${routeId}/stops`),
      fetchCandidateStops([...new Set(provinceIds)]),
    ])
      .then(([rows, stops]) => {
        if (cancelled) return;
        setItems(rows);
        setCandidates(stops);
      })
      .catch(() => toast.error("Không tải được điểm dừng."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, routeId]);

  const pickupItems = useMemo(
    () => items.filter((item) => matchesColumn(item, "pickup")),
    [items],
  );
  const dropoffItems = useMemo(
    () => items.filter((item) => matchesColumn(item, "dropoff")),
    [items],
  );

  function handleStopCreated(stop) {
    setCandidates((prev) => [...prev, stop]);
  }

  function handleRemove(item) {
    confirm({
      title: "Xóa điểm dừng khỏi tuyến?",
      onConfirm: async () => {
        await adminDelete(`/admin/route-stops/${item.id}`);
        toast.success("Đã xóa");
        reload();
      },
    });
  }

  async function handleReorderColumn(column, orderedColumnIds) {
    const otherColumn = column === "pickup" ? "dropoff" : "pickup";
    const otherIds = items
      .filter((item) => matchesColumn(item, otherColumn))
      .map((item) => item.id)
      .filter((id) => !orderedColumnIds.includes(id));
    const allIds = [...orderedColumnIds, ...otherIds];

    setItems((prev) => {
      const byId = new Map(prev.map((p) => [p.id, p]));
      return allIds.map((id) => byId.get(id)).filter(Boolean);
    });

    try {
      await adminReorder(`/admin/routes/${routeId}/stops/reorder`, allIds);
    } catch {
      toast.error("Không thể lưu thứ tự.");
      reload();
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" headerVariant="primary">
        <DialogHeader variant="primary">
          <DialogTitle variant="primary">
            Điểm đón / trả — {routeName}
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4 px-6 py-5">
          {loading ? (
            <p className="text-sm text-admin-muted">Đang tải…</p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              <StopColumn
                title="Điểm đón"
                stopType="pickup"
                items={pickupItems}
                routeId={routeId}
                candidates={candidates}
                defaultProvinceId={provinceIds[0]}
                onStopCreated={handleStopCreated}
                onAdded={reload}
                onRemove={handleRemove}
                onReorder={(ids) => handleReorderColumn("pickup", ids)}
              />
              <StopColumn
                title="Điểm trả"
                stopType="dropoff"
                items={dropoffItems}
                routeId={routeId}
                candidates={candidates}
                defaultProvinceId={provinceIds[0]}
                onStopCreated={handleStopCreated}
                onAdded={reload}
                onRemove={handleRemove}
                onReorder={(ids) => handleReorderColumn("dropoff", ids)}
              />
            </div>
          )}
        </DialogBody>
        {dialog}
      </DialogContent>
    </Dialog>
  );
}
