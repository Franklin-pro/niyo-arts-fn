"use client";

import { useState } from "react";
import { Alert, App, Button, Card, Col, Empty, Form, Input, Popconfirm, Row, Space, Spin, Typography } from "antd";
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { CloudinaryImageUpload } from "@/components/admin/cloudinary-image-upload";
import { AdminFeedback, AdminPageHeader, useAdminResource } from "@/features/admin/admin-shared";
import { adminApi, ApiRequestError } from "@/services/api";
import type { AdminFoundationPageInput } from "@/services/api";
import { GalleryDropzone } from "./image-dropzone";

type Values = Omit<AdminFoundationPageInput, "intro_text"> & { intro_text?: string };

export function FoundationPageManagement() {
  const [form] = Form.useForm<Values>();
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const { data: page, error: loadError, loading } = useAdminResource(
    () => adminApi.foundation.get().then(({ data }) => data).catch((reason: unknown) => {
      if (reason instanceof ApiRequestError && reason.status === 404 && reason.message === "Foundation page has not been created.") return null;
      throw reason;
    }), [refresh],
  );

  const values: Values = {
    title: page?.title || "",
    hero_title: page?.hero_title || "",
    hero_image_url: page?.hero_image_url || "",
    intro_title: page?.intro_title || "",
    intro_text: Array.isArray(page?.intro_text) ? page.intro_text.join("\n\n") : page?.intro_text || page?.body || "",
    intro_image_url: page?.intro_image_url || "",
    donate_url: page?.donate_url || "",
    gallery_images: page?.gallery_images || [],
  };

  async function save(input: Values) {
    setBusy(true); setError("");
    try {
      const payload: Values = {
        ...input,
        title: input.title?.trim(),
        hero_title: input.hero_title?.trim(),
        intro_title: input.intro_title?.trim(),
        intro_text: typeof input.intro_text === "string" ? input.intro_text.trim() : input.intro_text,
        hero_image_url: input.hero_image_url?.trim(),
        intro_image_url: input.intro_image_url?.trim(),
        donate_url: input.donate_url?.trim(),
        // order is now whatever order the admin arranged, so display_order = position
        gallery_images: input.gallery_images?.map((image, index) => ({
          ...image,
          image_url: image.image_url?.trim() || image.url?.trim(),
          alt_text: image.alt_text?.trim(),
          caption: image.caption?.trim(),
          display_order: index,
        })),
      };
      if (page) await adminApi.foundation.update(payload);
      else await adminApi.foundation.create(payload);
      setCreating(false);
      setRefresh((current) => current + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save foundation page."); }
    finally { setBusy(false); }
  }

  async function removePage() {
    setBusy(true); setError("");
    try { await adminApi.foundation.remove(); form.resetFields(); setRefresh((current) => current + 1); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to delete foundation page."); }
    finally { setBusy(false); }
  }

  const showForm = !loading && !loadError && (page || creating);

  return <App>
    <AdminPageHeader title="Foundation page" description="Edit what visitors see on the public foundation page." />
    <AdminFeedback error={loadError} />
    {error && <Alert type="error" showIcon title={error} className="adm-feedback" style={{ marginBottom: 16 }} />}
    {loading && <div role="status"><Spin /> Loading foundation page…</div>}
    {!loading && !loadError && !page && !creating && <Empty description="The foundation page hasn’t been created yet.">
      <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>Create foundation page</Button>
    </Empty>}

    {showForm && <Form<Values>
      key={page?.id || (page ? "existing" : "new")}
      form={form} layout="vertical" initialValues={values} onFinish={save} requiredMark="optional"
    >
      <Row gutter={[24, 24]}>
        {/* Left: text content */}
        <Col xs={24} lg={14}>
          <Space orientation="vertical" size={24} style={{ width: "100%" }}>
            <Card title="Page basics">
              <Form.Item name="title" label="Page title" rules={[{ required: true, whitespace: true, message: "Enter a page title." }]}>
                <Input />
              </Form.Item>
              <Form.Item name="donate_url" label="Donation link" rules={[{ type: "url", warningOnly: true, message: "This doesn’t look like a full link." }]} style={{ marginBottom: 0 }}>
                <Input placeholder="https://…" />
              </Form.Item>
            </Card>

            <Card title="Hero">
              <Form.Item name="hero_title" label="Heading">
                <Input />
              </Form.Item>
              <Form.Item name="hero_image_url" label="Hero image" extra="Wide images work best." style={{ marginBottom: 0 }}>
                <CloudinaryImageUpload disabled={busy} onUploadingChange={setUploading} />
              </Form.Item>
            </Card>

            <Card title="Introduction">
              <Form.Item name="intro_title" label="Heading">
                <Input />
              </Form.Item>
              <Form.Item name="intro_text" label="Text" extra="Leave a blank line between paragraphs.">
                <Input.TextArea autoSize={{ minRows: 6, maxRows: 16 }} />
              </Form.Item>
              <Form.Item name="intro_image_url" label="Image" style={{ marginBottom: 0 }}>
                <CloudinaryImageUpload disabled={busy} onUploadingChange={setUploading} />
              </Form.Item>
            </Card>
          </Space>
        </Col>

        {/* Right: gallery */}
        <Col xs={24} lg={10}>
          <Card title="Gallery" extra={<Form.Item noStyle shouldUpdate>{() => {
            const n = (form.getFieldValue("gallery_images") || []).length;
            return <Typography.Text type="secondary">{n} {n === 1 ? "image" : "images"}</Typography.Text>;
          }}</Form.Item>}>
            <Form.List name="gallery_images">
              {(fields, { add, remove, move }) => <Space orientation="vertical" size={12} style={{ width: "100%" }}>
                <GalleryDropzone
                  disabled={busy}
                  onUploadingChange={setUploading}
                  onFiles={(urls: string[]) => urls.forEach((image_url: string) => add({ image_url, alt_text: "", caption: "" }))}
                />
                {fields.length === 0 && <Typography.Text type="secondary">No gallery images yet.</Typography.Text>}
                {fields.map(({ key, name, ...rest }, index) => (
                  <Card size="small" key={key}>
                    <div style={{ display: "flex", gap: 12 }}>
                      <Form.Item {...rest} name={[name, "image_url"]} rules={[{ required: true, message: "Image is missing." }]} style={{ width: 96, flex: "none", marginBottom: 0 }}>
                        <Thumb />
                      </Form.Item>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <Form.Item {...rest} name={[name, "alt_text"]} label="Alt text" style={{ marginBottom: 8 }}>
                          <Input placeholder="Describe the image" />
                        </Form.Item>
                        <Form.Item {...rest} name={[name, "caption"]} label="Caption" style={{ marginBottom: 0 }}>
                          <Input />
                        </Form.Item>
                        <Form.Item {...rest} name={[name, "id"]} hidden><Input /></Form.Item>
                      </div>
                    </div>
                    <Space style={{ marginTop: 12 }} size={4}>
                      <Button size="small" icon={<ArrowUpOutlined />} aria-label="Move up" disabled={index === 0} onClick={() => move(index, index - 1)} />
                      <Button size="small" icon={<ArrowDownOutlined />} aria-label="Move down" disabled={index === fields.length - 1} onClick={() => move(index, index + 1)} />
                      <Button size="small" danger icon={<DeleteOutlined />} onClick={() => remove(name)}>Remove</Button>
                    </Space>
                  </Card>
                ))}
              </Space>}
            </Form.List>
          </Card>
        </Col>
      </Row>

      {/* Sticky action bar */}
      <div style={{
        position: "sticky", bottom: 0, marginTop: 24, padding: "12px 0", zIndex: 5,
        display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12,
        background: "var(--ant-color-bg-layout, #f5f5f5)", borderTop: "1px solid var(--ant-color-border-secondary, #f0f0f0)",
      }}>
        <Space>
          <Button type="primary" htmlType="submit" loading={busy} disabled={uploading}>
            {page ? "Save changes" : "Create foundation page"}
          </Button>
          {uploading && <Typography.Text type="secondary">Waiting for uploads to finish…</Typography.Text>}
          {!page && <Button onClick={() => setCreating(false)} disabled={busy}>Cancel</Button>}
        </Space>
        {page && <Popconfirm title="Delete the foundation page and its gallery?" onConfirm={() => void removePage()} okText="Delete" cancelText="Cancel">
          <Button danger loading={busy}>Delete page</Button>
        </Popconfirm>}
      </div>
    </Form>}
  </App>;
}

/** Read-only thumbnail that plugs into Form.Item (value = image url). */
function Thumb({ value }: { value?: string }) {
  return value
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={value} alt="" style={{ width: 96, height: 96, objectFit: "cover", borderRadius: 6, display: "block" }} />
    : <div style={{ width: 96, height: 96, borderRadius: 6, background: "rgba(0,0,0,.04)" }} />;
}
