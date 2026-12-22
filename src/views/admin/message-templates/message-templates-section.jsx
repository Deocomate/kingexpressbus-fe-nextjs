"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { CrudSection } from "@/components/admin/crud-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const schema = z.object({
  title: z.string().trim().min(1, "Bắt buộc").max(255),
  content: z.string().trim().min(1, "Bắt buộc").max(5000),
});

function CopyMessageButton({ content }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast.success("Đã copy tin nhắn");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Không thể sao chép.");
    }
  }
  return (
    <Button type="button" variant="outline" size="sm" onClick={copy}>
      {copied ? (
        <Check className="size-3.5 text-admin-success" />
      ) : (
        <Copy className="size-3.5" />
      )}
      Copy
    </Button>
  );
}

const columns = [
  {
    accessorKey: "title",
    header: "Tên mẫu",
    cell: ({ getValue }) => (
      <span className="block min-w-32 max-w-56 break-words font-medium text-admin-ink">
        {getValue()}
      </span>
    ),
  },
  {
    accessorKey: "content",
    header: "Nội dung",
    cell: ({ getValue }) => (
      <p
        title={getValue()}
        className="line-clamp-4 min-w-60 max-w-2xl whitespace-pre-line break-words text-sm text-admin-muted"
      >
        {getValue()}
      </p>
    ),
  },
  {
    id: "copy",
    header: "",
    cell: ({ row }) => <CopyMessageButton content={row.original.content} />,
  },
];

export function MessageTemplatesSection() {
  return (
    <CrudSection
      title="Danh sách mẫu tin nhắn"
      resourcePath="/admin/message-templates"
      columns={columns}
      schema={schema}
      createLabel="Thêm mẫu"
      emptyFormValues={{ title: "", content: "" }}
      toFormValues={(item) => ({ title: item.title, content: item.content })}
      reorderable
      reorderLabel={(item) => item.title}
      renderFields={(form) => (
        <>
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tên mẫu</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="VD: Nhắc giờ đón khách" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="content"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nội dung tin nhắn</FormLabel>
                <FormControl>
                  <Textarea {...field} rows={10} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </>
      )}
    />
  );
}
