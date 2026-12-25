"use client";

import { useState } from "react";
import { z } from "zod";
import { CrudSection } from "@/components/admin/crud-section";
import { ResourceSelect } from "@/components/admin/resource-select";
import { FilterBar, FilterField } from "@/components/admin/filter-bar";
import { ProvinceFilter } from "@/components/admin/province-filter";
import { Input } from "@/components/ui/input";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

/** Optional decimal degrees, kept as text in the form. */
const coordinate = (limit) =>
  z
    .string()
    .trim()
    .refine(
      (text) => !text || (/^-?\d+(\.\d+)?$/.test(text) && Math.abs(Number(text)) <= limit),
      "Tọa độ không hợp lệ",
    );

const schema = z.object({
  province_id: z.number().nullable().optional(),
  district_id: z.number({ error: "Bắt buộc" }).nullable(),
  name: z.string().min(1, "Bắt buộc").max(1000),
  address: z.string().min(1, "Bắt buộc").max(1000),
  map_url: z
    .string()
    .trim()
    .max(1000)
    .regex(/^(https:\/\/\S+)?$/, "Link phải bắt đầu bằng https://"),
  latitude: coordinate(90),
  longitude: coordinate(180),
});

const columns = [
  { accessorKey: "province_name", header: "Tỉnh/Thành phố" },
  { accessorKey: "district_name", header: "Quận/Huyện" },
  { accessorKey: "name", header: "Tên" },
  { accessorKey: "address", header: "Địa chỉ" },
];

export function StopsSection() {
  const [provinceFilter, setProvinceFilter] = useState(null);
  const [districtFilter, setDistrictFilter] = useState(null);

  const filters = (
    <FilterBar>
      <ProvinceFilter
        value={provinceFilter}
        onChange={(value) => {
          setProvinceFilter(value);
          setDistrictFilter(null);
        }}
      />
      <FilterField label="Quận/Huyện">
        <ResourceSelect
          resourcePath="/admin/districts"
          labelKey="name"
          value={districtFilter}
          onChange={setDistrictFilter}
          placeholder="Tất cả quận/huyện"
          allowClear
          clearLabel="Tất cả quận/huyện"
          extraParams={
            provinceFilter ? { province_id: provinceFilter } : undefined
          }
          disabled={!provinceFilter}
        />
      </FilterField>
    </FilterBar>
  );

  return (
    <CrudSection
      title="Điểm đón/trả"
      resourcePath="/admin/stops"
      columns={columns}
      pageSize={50}
      groupBy="province_name"
      groupLabel={(value) => value}
      extraParams={{
        province_id: provinceFilter ?? undefined,
        district_id: districtFilter ?? undefined,
      }}
      filters={filters}
      schema={schema}
      emptyFormValues={{
        province_id: null,
        district_id: null,
        name: "",
        address: "",
        map_url: "",
        latitude: "",
        longitude: "",
      }}
      reorderable
      reorderLabel={(item) => item.name}
      toFormValues={(item) => ({
        province_id: item.province_id ?? null,
        district_id: item.district_id,
        name: item.name,
        address: item.address,
        map_url: item.map_url ?? "",
        latitude: String(item.latitude ?? ""),
        longitude: String(item.longitude ?? ""),
      })}
      transformSubmit={(values) => ({
        district_id: values.district_id,
        name: values.name,
        address: values.address,
        map_url: values.map_url.trim() || null,
        latitude: values.latitude.trim() ? Number(values.latitude) : null,
        longitude: values.longitude.trim() ? Number(values.longitude) : null,
      })}
      renderFields={(form) => (
        <>
          <FormField
            control={form.control}
            name="province_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tỉnh/Thành phố</FormLabel>
                <FormControl>
                  <ResourceSelect
                    resourcePath="/admin/provinces"
                    labelKey="name"
                    value={field.value}
                    onChange={(value) => {
                      field.onChange(value);
                      form.setValue("district_id", null);
                    }}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="district_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Quận/Huyện</FormLabel>
                <FormControl>
                  <ResourceSelect
                    resourcePath="/admin/districts"
                    labelKey="name"
                    value={field.value}
                    onChange={field.onChange}
                    disabled={!form.watch("province_id")}
                    extraParams={
                      form.watch("province_id")
                        ? { province_id: form.watch("province_id") }
                        : undefined
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tên</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="address"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Địa chỉ</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="map_url"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Link Google Maps</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="https://maps.app.goo.gl/..." />
                </FormControl>
                <p className="text-sm text-muted-foreground">
                  Đổi link thì đổi luôn tọa độ. Đủ cả ba ô thì điểm hiện trên bản đồ ở trang chủ.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="latitude"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vĩ độ</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="21.0335" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="longitude"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Kinh độ</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="105.8478" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </>
      )}
    />
  );
}
