"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Form, Input, Select, Space, Tag } from "antd";
import { CloudinaryImageUpload } from "@/components/admin/cloudinary-image-upload";
import { AdminFeedback, AdminPageHeader, useAdminResource } from "@/features/admin/admin-shared";
import { slugFromTitle } from "@/lib/admin-utils";
import { adminApi } from "@/services/api";
import type { AdminCollectionInput } from "@/services/api";

type CollectionFormValues = AdminCollectionInput;
const EMPTY: CollectionFormValues = { slug: "", title: "", line: "", description: "", imageUrl: "", productSlugs: [] };

export function CollectionForm({ slug }: { slug?: string }) {
  const router = useRouter();
  const [form] = Form.useForm<CollectionFormValues>();
  const { data: initial, error: loadError, loading } = useAdminResource(
    () => slug ? adminApi.collections.get(slug).then(({ data }) => data) : Promise.resolve(null),
    [slug],
  );
  const { data: products, error: productsError } = useAdminResource(
    () => adminApi.products.list().then(({ data }) => data),
    [],
  );
  const [slugFollowsTitle, setSlugFollowsTitle] = useState(!slug);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    if (!initial) return;
    const products = Array.isArray(initial.products) ? initial.products.map((product) => product.slug) : [];
    form.setFieldsValue({
      slug: String(initial.slug || ""), title: String(initial.title || ""),
      line: String(initial.line || ""), description: String(initial.description || ""),
      imageUrl: String(initial.imageUrl || ""), productSlugs: products,
    });
  }, [form, initial]);
  const save = async (values: CollectionFormValues) => {
    setBusy(true); setError("");
    const input: AdminCollectionInput = { ...values, productSlugs: values.productSlugs ?? [] };
    try {
      if (slug) await adminApi.collections.update(slug, input);
      else await adminApi.collections.create(input);
      router.push("/admin/collections"); router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save collection."); }
    finally { setBusy(false); }
  };
  if (loading) return <p role="status">Loading collection…</p>;
  if (slug && loadError) return <AdminFeedback error={loadError} />;
  if (slug && !initial) return <p role="status">Collection not found.</p>;
  return <>
    <AdminPageHeader title={slug ? "Edit collection" : "New collection"} action={<Link href="/admin/collections" className="adm-link">Back to collections</Link>} />
    <AdminFeedback error={error} />
    <Form
      form={form}
      layout="vertical"
      className="adm-feature-form"
      initialValues={EMPTY}
      onFinish={save}
      onValuesChange={(changed, values) => {
        if (Object.hasOwn(changed, "slug")) setSlugFollowsTitle(false);
        if (Object.hasOwn(changed, "title") && slugFollowsTitle) form.setFieldValue("slug", slugFromTitle(values.title || ""));
      }}
    >
      <Form.Item name="title" label="Title" rules={[{ required: true }]}><Input placeholder="Enter collection title" /></Form.Item>
      <Form.Item name="slug" label="Slug" rules={[{ required: true }]}><Input placeholder="Enter collection slug" /></Form.Item>
      <Form.Item name="line" label="Line" rules={[{ required: true }]}><Input placeholder="Enter collection line" /></Form.Item>
      <Form.Item name="imageUrl" label="Collection image" className="adm-feature-form-wide" rules={[{ required: true, message: "Upload a collection image." }, { type: "url", message: "The uploaded image URL is invalid." }]}>
        <CloudinaryImageUpload disabled={busy} onUploadingChange={setUploading} />
      </Form.Item>
      <Form.Item name="description" label="Description" className="adm-feature-form-wide" rules={[{ required: true }]}><Input.TextArea rows={5} placeholder="Enter collection description" /></Form.Item>
      <Form.Item name="productSlugs" label="Artworks" className="adm-feature-form-wide"
        validateStatus={productsError ? "error" : undefined} help={productsError || undefined}
        extra="Search and pick artworks. Draft artworks are hidden on the public site until published.">
        <Select
          mode="multiple"
          allowClear
          showSearch
          optionFilterProp="search"
          loading={!products && !productsError}
          placeholder="Select artworks"
          options={[
            ...(products ?? []).map((product) => ({
              value: product.slug,
              search: `${product.title} ${product.slug}`,
              label: (
                <Space size={6}>
                  <span>{product.title}</span>
                  {product.status === "draft" && <Tag color="orange">Draft</Tag>}
                  {product.availability === "sold" && <Tag color="red">Sold</Tag>}
                </Space>
              ),
            })),
            // Keep slugs already in the collection that are missing from the product list.
            ...(form.getFieldValue("productSlugs") ?? [])
              .filter((value: string) => !(products ?? []).some((product) => product.slug === value))
              .map((value: string) => ({ value, search: value, label: `${value} (not found)` })),
          ]}
        />
      </Form.Item>
      <Form.Item className="adm-feature-form-actions"><Button type="primary" htmlType="submit" loading={busy} disabled={uploading}>Save collection</Button></Form.Item>
    </Form>
  </>;
}
