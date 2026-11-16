"use client";

import { useAdminResource, AdminList } from "@/features/admin/admin-shared";
import { toAdminRows } from "@/lib/admin-utils";
import { adminApi, getProductGallery } from "@/services/api";
import type { ProductAvailability, ProductStatus } from "@/services/api";
import { useState } from "react";
import { Button, Popconfirm, Segmented, Space, Tag } from "antd";
import { CheckOutlined, DeleteOutlined } from "@ant-design/icons";

type StatusFilter = "all" | ProductStatus;

export function ProductList() {
  const [refresh, setRefresh] = useState(0);
  const [actionError, setActionError] = useState("");
  const [busySlug, setBusySlug] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const { data, error, loading } = useAdminResource(
    () => adminApi.products.list().then(({ data: products }) => toAdminRows(products)),
    [refresh],
  );
  const run = async (slug: string, action: () => Promise<unknown>, fallback: string) => {
    setBusySlug(slug); setActionError("");
    try {
      await action();
      setRefresh((current) => current + 1);
    } catch (reason) { setActionError(reason instanceof Error ? reason.message : fallback); }
    finally { setBusySlug(""); }
  };
  const remove = async (slug: string) => {
    if (!window.confirm(`Delete or deactivate product "${slug}"?`)) return;
    await run(slug, () => adminApi.products.remove(slug), "Unable to delete product.");
  };
  const rows = [...(data ?? [])]
    .filter((row) => filter === "all" || (row.status ?? "published") === filter)
    .sort((a, b) => {
      const aDate = new Date(String(a.uploadedAt || a.createdAt || 0)).getTime();
      const bDate = new Date(String(b.uploadedAt || b.createdAt || 0)).getTime();
      return (Number.isNaN(bDate) ? 0 : bDate) - (Number.isNaN(aDate) ? 0 : aDate);
    });
  return (
    <>
      <Segmented<StatusFilter>
        style={{ marginBottom: 16 }}
        value={filter}
        onChange={setFilter}
        options={[
          { label: "All", value: "all" },
          { label: "Draft", value: "draft" },
          { label: "Published", value: "published" },
        ]}
      />
      <AdminList
        title="Arts"
        singular="Artwork"
        rows={rows}
        loading={loading}
        error={error || actionError}
        createHref="/admin/products/new"
        detailHref={(row) => `/admin/products/${encodeURIComponent(String(row.slug || ""))}`}
        summary={(row) => String(row.title || row.slug || "Untitled product")}
        subtitle={(row) => [row.medium || row.category || row.type, row.price !== undefined ? `${row.currency || "USD"} ${row.price}` : ""].filter(Boolean).join(" · ")}
        image={(row) => getProductGallery({ images: row.images as never, imageUrl: String(row.imageUrl || "") })[0] ?? ""}
        controls={(row) => {
          const slug = String(row.slug || "");
          const isDraft = row.status === "draft";
          const availability: ProductAvailability = row.availability === "sold" ? "sold" : "available";
          const busy = busySlug === slug;
          return (
            <Space size={4} wrap>
              <Tag color={isDraft ? "orange" : "green"}>{isDraft ? "Draft" : "Published"}</Tag>
              <Tag color={availability === "sold" ? "red" : "blue"}>{availability === "sold" ? "Sold" : "Available"}</Tag>
              {isDraft && (
                <Button size="small" type="primary" icon={<CheckOutlined />} loading={busy}
                  onClick={() => void run(slug, () => adminApi.products.setStatus(slug, "published"), "Unable to approve product.")}>
                  Approve
                </Button>
              )}
              <Button size="small" loading={busy}
                onClick={() => void run(slug, () => adminApi.products.setAvailability(slug, availability === "sold" ? "available" : "sold"), "Unable to update availability.")}>
                {availability === "sold" ? "Mark available" : "Mark sold"}
              </Button>
              <Popconfirm title="Delete or deactivate this product?" description={String(row.title || row.slug || "")}
                onConfirm={() => void remove(slug)} okText="Continue" okButtonProps={{ danger: true }}>
                <Button type="text" danger icon={<DeleteOutlined />} loading={busy}
                  aria-label={`Delete ${String(row.title || row.slug || "product")}`} />
              </Popconfirm>
            </Space>
          );
        }}
      />
    </>
  );
}
