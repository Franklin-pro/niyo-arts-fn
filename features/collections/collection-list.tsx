"use client";

import { AdminList, useAdminResource } from "@/features/admin/admin-shared";
import { toAdminRows } from "@/lib/admin-utils";
import { adminApi } from "@/services/api";
import { useState } from "react";
import { Button, Popconfirm, Space, Switch } from "antd";
import { DeleteOutlined } from "@ant-design/icons";

export function CollectionList() {
  const [refresh, setRefresh] = useState(0);
  const [actionError, setActionError] = useState("");
  const [busySlug, setBusySlug] = useState("");
  const { data, error, loading } = useAdminResource(
    () => adminApi.collections.list().then(({ data }) => toAdminRows(data)),
    [refresh],
  );
  const setActive = async (slug: string, isActive: boolean) => {
    setBusySlug(slug); setActionError("");
    try { await adminApi.collections.setActive(slug, isActive); setRefresh((current) => current + 1); }
    catch (reason) { setActionError(reason instanceof Error ? reason.message : "Unable to update collection status."); }
    finally { setBusySlug(""); }
  };
  const remove = async (slug: string) => {
    setBusySlug(slug); setActionError("");
    try { await adminApi.collections.remove(slug); setRefresh((current) => current + 1); }
    catch (reason) { setActionError(reason instanceof Error ? reason.message : "Unable to delete collection."); }
    finally { setBusySlug(""); }
  };
  return <AdminList
    title="Collections" singular="collection" rows={data} error={error || actionError} loading={loading}
    createHref="/admin/collections/new"
    detailHref={(row) => `/admin/collections/${encodeURIComponent(String(row.slug || ""))}`}
    summary={(row) => String(row.title || row.slug || "Collection")}
    subtitle={(row) => [row.line, Array.isArray(row.products) ? `${row.products.length} works` : ""].filter(Boolean).join(" · ")}
    image={(row) => String(row.imageUrl || "")}
    controls={(row) => {
      const slug = String(row.slug || "");
      const title = String(row.title || slug || "collection");
      const isActive = row.isActive !== false;
      return <Space size={4}>
        <Switch checked={isActive} loading={busySlug === slug}
          checkedChildren="Active" unCheckedChildren="Inactive"
          aria-label={`${isActive ? "Deactivate" : "Activate"} ${title}`}
          onChange={(checked) => void setActive(slug, checked)} />
        <Popconfirm title="Delete this collection?" description={title}
          onConfirm={() => void remove(slug)} okText="Delete" okButtonProps={{ danger: true }}>
          <Button type="text" danger icon={<DeleteOutlined />} loading={busySlug === slug}
            aria-label={`Delete ${title}`} />
        </Popconfirm>
      </Space>;
    }}
  />;
}
