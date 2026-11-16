"use client";

import { AdminList, useAdminResource } from "@/features/admin/admin-shared";
import { toAdminRows } from "@/lib/admin-utils";
import { adminApi } from "@/services/api";
import { useState } from "react";
import { Button, Popconfirm } from "antd";
import type { TableColumnsType } from "antd";
import type { AdminRecord } from "@/lib/admin-utils";
import { DeleteOutlined } from "@ant-design/icons";

export function ArtistList() {
  const [refresh, setRefresh] = useState(0);
  const [actionError, setActionError] = useState("");
  const [busySlug, setBusySlug] = useState("");
  const { data, error, loading } = useAdminResource(async () => {
    const [artists, products] = await Promise.all([adminApi.artists.list(), adminApi.products.list()]);
    // Count each artist's works from the admin product list (drafts included).
    const counts = new Map<string, { total: number; available: number; sold: number }>();
    for (const product of products.data) {
      const key = product.artist?.slug;
      if (!key) continue;
      const entry = counts.get(key) ?? { total: 0, available: 0, sold: 0 };
      entry.total += 1;
      if (product.availability === "sold") entry.sold += 1;
      else entry.available += 1;
      counts.set(key, entry);
    }
    return toAdminRows(artists.data).map((artist) => ({
      ...artist,
      artCounts: counts.get(String(artist.slug)) ?? { total: 0, available: 0, sold: 0 },
    }));
  }, [refresh]);
  const countColumn = (title: string, field: "total" | "available" | "sold"): TableColumnsType<AdminRecord>[number] => ({
    title,
    key: `arts-${field}`,
    align: "right",
    responsive: ["sm"],
    render: (_, row) => (row.artCounts as { total: number; available: number; sold: number })[field],
  });
  const remove = async (slug: string) => {
    if (!window.confirm(`Delete or deactivate artist "${slug}"?`)) return;
    setBusySlug(slug); setActionError("");
    try { await adminApi.artists.remove(slug); setRefresh((current) => current + 1); }
    catch (reason) { setActionError(reason instanceof Error ? reason.message : "Unable to delete artist."); }
    finally { setBusySlug(""); }
  };
  return <AdminList
    title="Artists" singular="artist" rows={data} error={error || actionError} loading={loading}
    createHref="/admin/artists/new"
    extraColumns={[countColumn("Arts", "total"), countColumn("Available", "available"), countColumn("Sold", "sold")]}
    detailHref={(row) => `/admin/artists/${encodeURIComponent(String(row.slug || ""))}`}
    summary={(row) => String(row.name || row.slug || "Artist")}
    subtitle={(row) => [row.medium, row.location].filter(Boolean).join(" · ")}
    image={(row) => String(row.imageUrl || "https://static.vecteezy.com/system/resources/previews/067/213/562/non_2x/simple-male-avatar-icon-flat-design-profile-picture-free-vector.jpg")}
    controls={(row) => <Popconfirm title="Delete or deactivate this artist?" description={String(row.name || row.slug || "")}
      onConfirm={() => void remove(String(row.slug || ""))} okText="Continue" okButtonProps={{ danger: true }}>
      <Button type="text" danger icon={<DeleteOutlined />} loading={busySlug === String(row.slug || "")}
        aria-label={`Delete ${String(row.name || row.slug || "artist")}`} />
    </Popconfirm>}
  />;
}
