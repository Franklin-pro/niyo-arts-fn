"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Alert, Button, Divider, Form, Input, InputNumber, Modal, Select, Space, Upload } from "antd";
import type { UploadFile, UploadProps } from "antd";
import { ArrowLeftOutlined, InboxOutlined, PlusOutlined } from "@ant-design/icons";
import { CloudinaryImageUpload } from "@/components/admin/cloudinary-image-upload";
import { AdminFeedback, AdminPageHeader, useAdminResource } from "@/features/admin/admin-shared";
import { ProductDescriptionEditor } from "@/features/products/product-description-editor";
import { slugFromTitle, toAdminRows } from "@/lib/admin-utils";
import { sanitizeProductDescription } from "@/lib/product-description";
import { adminApi } from "@/services/api";
import type { AdminArtistInput, AdminProductInput, ProductStatus } from "@/services/api";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const EMPTY: AdminProductInput = {
  slug: "", title: "", artistId: "", medium: "", price: 0,
  currency: "RWF", size: "", description: "",
};

type CurrencyOption = { value: string; label: string };
const FALLBACK_CURRENCIES: CurrencyOption[] = [
  ["RWF", "Rwandan franc"], ["USD", "United States dollar"], ["EUR", "Euro"], ["GBP", "British pound"],
  ["KES", "Kenyan shilling"], ["UGX", "Ugandan shilling"], ["TZS", "Tanzanian shilling"],
].map(([value, name]) => ({ value, label: `${value} — ${name}` }));

// Every ISO currency from the browser's built-in Intl data: no network request, so no CORS or outage.
function getAllCurrencies(): CurrencyOption[] {
  try {
    const codes = (Intl as unknown as { supportedValuesOf: (key: "currency") => string[] }).supportedValuesOf("currency");
    const names = new Intl.DisplayNames(["en"], { type: "currency" });
    return codes.map((code) => ({ value: code, label: `${code} — ${names.of(code) ?? code}` }));
  } catch {
    return FALLBACK_CURRENCIES;
  }
}
const ALL_CURRENCIES = getAllCurrencies();

function currentFile(uid: string, name: string, url: string): UploadFile {
  return { uid, name, status: "done", url };
}

function pickedFiles(list: UploadFile[]): File[] {
  return list.map((item) => item.originFileObj).filter((file): file is NonNullable<typeof file> => Boolean(file)) as File[];
}

export function ProductForm({ slug }: { slug?: string }) {
  const router = useRouter();
  const [form] = Form.useForm<AdminProductInput>();
  const { data: initial, error: loadError, loading } = useAdminResource(
    () => slug
      ? adminApi.products.list().then(({ data }) => toAdminRows(data).find((row) => row.slug === slug) ?? null)
      : Promise.resolve(null),
    [slug],
  );
  const currencies = ALL_CURRENCIES;
  const [artistsVersion, setArtistsVersion] = useState(0);
  const [artistModalOpen, setArtistModalOpen] = useState(false);
  const [artistDropdownOpen, setArtistDropdownOpen] = useState(false);
  const [artistForm] = Form.useForm<AdminArtistInput>();
  const [artistBusy, setArtistBusy] = useState(false);
  const [artistUploading, setArtistUploading] = useState(false);
  const [artistError, setArtistError] = useState("");
  const { data: artists, error: artistsError } = useAdminResource(
    () => adminApi.artists.list().then(({ data }) => toAdminRows(data)),
    [artistsVersion],
  );

  const createArtist = async (values: AdminArtistInput) => {
    setArtistBusy(true);
    setArtistError("");
    try {
      const { data: created } = await adminApi.artists.create(values);
      setArtistsVersion((current) => current + 1);
      form.setFieldValue("artistId", String(created.id));
      artistForm.resetFields();
      setArtistModalOpen(false);
    } catch (reason) {
      setArtistError(reason instanceof Error ? reason.message : "Unable to create artist.");
    } finally {
      setArtistBusy(false);
    }
  };
  const [slugFollowsTitle, setSlugFollowsTitle] = useState(!slug);
  const [error, setError] = useState("");
  const [busyStatus, setBusyStatus] = useState<ProductStatus | null>(null);
  const [frontList, setFrontList] = useState<UploadFile[]>([]);
  const [othersList, setOthersList] = useState<UploadFile[]>([]);
  const nextStatus = useRef<ProductStatus>("published");

  // Load the saved images into the pickers when the product arrives (during render, not in an effect).
  const [loadedInitial, setLoadedInitial] = useState(initial);
  if (loadedInitial !== initial) {
    setLoadedInitial(initial);
    if (initial) {
      const images = (initial.images && typeof initial.images === "object" ? initial.images : {}) as Record<string, unknown>;
      const front = typeof images.front === "string" ? images.front : String(initial.imageUrl || "");
      // Older products keep their right/left views; show them with the extra images.
      const others = [
        ...(Array.isArray(images.others) ? images.others : []),
        images.right,
        images.left,
      ].filter((url): url is string => typeof url === "string" && Boolean(url));
      setFrontList(front ? [currentFile("current-front", "Current front image", front)] : []);
      setOthersList(others.map((url, index) => currentFile(`current-other-${index}`, `Current image ${index + 1}`, url)));
    }
  }

  useEffect(() => {
    if (!initial) return;
    form.setFieldsValue({
      slug: String(initial.slug || ""),
      title: String(initial.title || ""),
      artistId: String(initial.artistId || ""),
      medium: String(initial.medium || initial.type || ""),
      price: Number(initial.price) || 0,
      currency: String(initial.currency || "RWF"),
      size: String(initial.size || ""),
      description: String(initial.description || ""),
    });
  }, [form, initial]);

  const save = async (values: AdminProductInput) => {
    const status = nextStatus.current;
    const [front] = pickedFiles(frontList);
    const others = pickedFiles(othersList);
    if (!slug && !front) {
      setError("Upload a front image before saving the product.");
      return;
    }

    setBusyStatus(status);
    setError("");
    try {
      const input: AdminProductInput = {
        ...values,
        description: sanitizeProductDescription(values.description),
        status,
      };
      if (slug) {
        await adminApi.products.update(slug, input, {
          ...(front ? { front } : {}),
          ...(others.length ? { others } : {}),
        });
      } else {
        await adminApi.products.create(input, { front, ...(others.length ? { others } : {}) });
      }
      router.push("/admin/products");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save product.");
    } finally {
      setBusyStatus(null);
    }
  };

  const submitAs = (status: ProductStatus) => {
    nextStatus.current = status;
    form.submit();
  };

  const beforeUpload: NonNullable<UploadProps["beforeUpload"]> = (file) => {
    if (!file.type.startsWith("image/")) {
      setError("Choose image files for the artwork.");
      return Upload.LIST_IGNORE;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError("Artwork images must be 10 MB or smaller.");
      return Upload.LIST_IGNORE;
    }
    setError("");
    return false;
  };

  if (loading) return <p role="status">Loading product…</p>;
  if (slug && loadError) return <AdminFeedback error={loadError} />;
  if (slug && !initial) return <p role="status">Product not found.</p>;
  const busy = busyStatus !== null;
  const currentStatus = initial?.status === "draft" ? "draft" : initial?.status === "published" ? "published" : null;
  return (
    <>
      <AdminPageHeader title={slug ? "Edit artwork" : "New artwork"} action={<Link className="adm-link" href="/admin/products"><ArrowLeftOutlined /> Back to artworks</Link>} />
      <AdminFeedback error={error || artistsError} />
      {artistsError && <Alert showIcon type="error" title={artistsError} />}
      <Form
        form={form}
        layout="vertical"
        className="adm-feature-form"
        initialValues={EMPTY}
        onFinish={save}
        onValuesChange={(changed, values) => {
          if (Object.hasOwn(changed, "slug")) setSlugFollowsTitle(false);
          if (Object.hasOwn(changed, "title") && slugFollowsTitle) form.setFieldValue("slug", slugFromTitle(values.title || ""));
          setError("");
        }}
      >
        <Form.Item name="title" label="Title" rules={[{ required: true }, { max: 180 }]}><Input placeholder="Enter product title" /></Form.Item>
        <Form.Item name="slug" label="Slug" rules={[{ required: true }, { max: 180 }]}><Input placeholder="Enter product slug" /></Form.Item>
    
        <Form.Item name="medium" label="Medium" rules={[{ required: true }]}><Input placeholder="Enter product medium (e.g. Oil on canvas)" /></Form.Item>
         <Form.Item name="size" label="Size" extra="For example: 30 x 40 cm">
          <Input maxLength={120} placeholder="30 x 40 cm" />
        </Form.Item>
        <Form.Item name="price" label="Price" rules={[{ required: true, type: "number", min: 0 }]}><InputNumber min={0} precision={2} className="w-full" /></Form.Item>
        <Form.Item name="currency" label="Currency" rules={[{ required: true }]}>
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Select a currency"
            options={[
              ...currencies,
              ...(form.getFieldValue("currency") && !currencies.some((c) => c.value === form.getFieldValue("currency"))
                ? [{ value: form.getFieldValue("currency"), label: form.getFieldValue("currency") }]
                : []),
            ]}
          />
        </Form.Item>
            <Form.Item label="Artist" required>
          <Space.Compact style={{ width: "100%" }}>
            <Form.Item name="artistId" noStyle rules={[{ required: true, message: "Select an artist" }]}>
              <Select
                showSearch
                optionFilterProp="label"
                style={{ width: "100%" }}
                options={[
                  ...(artists ?? []).map((artist) => ({ value: String(artist.id), label: String(artist.name || artist.slug) })),
                  ...(form.getFieldValue("artistId") && !(artists ?? []).some((artist) => String(artist.id) === form.getFieldValue("artistId"))
                    ? [{ value: form.getFieldValue("artistId"), label: `${form.getFieldValue("artistId")} (unknown)` }]
                    : []),
                ]}
                placeholder="Select an artist"
                open={artistDropdownOpen}
                onOpenChange={setArtistDropdownOpen}
                popupRender={(menu) => (
                  <>
                    <Button
                      type="text"
                      block
                      icon={<PlusOutlined />}
                      style={{ textAlign: "left" }}
                      onClick={() => { setArtistDropdownOpen(false); setArtistModalOpen(true); }}
                    >
                      Add new artist
                    </Button>
                    <Divider style={{ margin: "4px 0 8px" }} />
                    {menu}
                  </>
                )}
              />
            </Form.Item>
          </Space.Compact>
        </Form.Item>
        <Form.Item label="Front image" className="adm-feature-form-wide" required={!slug}
          extra={slug ? "Choose a new image to replace the current front image." : "Required: exactly one image."}>
          <Upload
            accept="image/*"
            maxCount={1}
            listType="picture-card"
            fileList={frontList}
            disabled={busy}
            beforeUpload={beforeUpload}
            onChange={({ fileList }) => setFrontList(fileList)}
          >
            {frontList.length < 1 && (
              <div>
                <InboxOutlined />
                <div>Choose front image</div>
              </div>
            )}
          </Upload>
        </Form.Item>
        <Form.Item label="Other images (optional)" className="adm-feature-form-wide"
          extra={slug ? "Choosing new images replaces the whole current list, so select every image you want to keep." : "Add as many extra views as you like."}>
          <Upload
            accept="image/*"
            multiple
            listType="picture-card"
            fileList={othersList}
            disabled={busy}
            beforeUpload={beforeUpload}
            onChange={({ fileList }) =>
              // New picks replace the existing images (the API replaces the whole list).
              setOthersList(fileList.some((item) => item.originFileObj) ? fileList.filter((item) => item.originFileObj) : fileList)}
          >
            <div>
              <InboxOutlined />
              <div>Choose images</div>
            </div>
          </Upload>
        </Form.Item>
        <Form.Item
          name="description"
          label="Description"
          className="adm-feature-form-wide"
          rules={[{ required: true, message: "Enter a description for the artwork." }]}
        >
          <ProductDescriptionEditor />
        </Form.Item>
        <Form.Item className="adm-feature-form-actions">
          <Space wrap>
            <Button onClick={() => submitAs("draft")} loading={busyStatus === "draft"} disabled={busy}>Save as draft</Button>
            <Button type="primary" onClick={() => submitAs("published")} loading={busyStatus === "published"} disabled={busy}>
              {currentStatus === "published" ? "Save & keep published" : "Publish"}
            </Button>
          </Space>
        </Form.Item>
      </Form>
      <Modal
        title="New artist"
        open={artistModalOpen}
        onCancel={() => setArtistModalOpen(false)}
        onOk={() => artistForm.submit()}
        okText="Save artist"
        confirmLoading={artistBusy}
        okButtonProps={{ disabled: artistUploading }}
        destroyOnHidden={false}
        forceRender
      >
        {artistError && <Alert showIcon type="error" title={artistError} style={{ marginBottom: 12 }} />}
        <Form
          form={artistForm}
          layout="vertical"
          initialValues={{ slug: "", name: "", location: "", bio: "", imageUrl: "" }}
          onFinish={createArtist}
          onValuesChange={(changed, values) => {
            if (Object.hasOwn(changed, "name") && !artistForm.isFieldTouched("slug")) {
              artistForm.setFieldValue("slug", slugFromTitle(values.name || ""));
            }
          }}
        >
          <Form.Item name="name" label="Name" rules={[{ required: true }, { min: 2, max: 160 }]}><Input placeholder="Enter artist name" /></Form.Item>
          <Form.Item name="slug" label="Slug" rules={[{ required: true }, { max: 180 }]}><Input placeholder="Enter artist slug" /></Form.Item>
          <Form.Item name="location" label="Location" rules={[{ required: true }]}><Input placeholder="Enter artist location" /></Form.Item>
          <Form.Item name="imageUrl" label="Portrait image (optional)" rules={[{ type: "url", message: "The uploaded image URL is invalid." }]}>
            <CloudinaryImageUpload disabled={artistBusy} onUploadingChange={setArtistUploading} />
          </Form.Item>
          <Form.Item name="bio" label="Bio" rules={[{ required: true }]}><Input.TextArea rows={4} placeholder="Enter artist bio ..." /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}
