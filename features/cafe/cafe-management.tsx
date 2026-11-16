"use client";

import { useEffect, useState } from "react";
import {
  Button,
  Card,
  Checkbox,
  Image,
  Modal,
  Popconfirm,
  Radio,
  Space,
  Typography,
  Upload,
} from "antd";
import type { UploadProps } from "antd";
import { DeleteOutlined, EyeOutlined, UploadOutlined } from "@ant-design/icons";
import { AdminFeedback, AdminPageHeader } from "@/features/admin/admin-shared";
import { adminApi, getCafeMenuPdfUrl } from "@/services/api";
import { safeExternalUrl } from "@/lib/safe-url";
import type { CafeGalleryImage, CafeMenu, CafeMenuType } from "@/services/api";
import menuCover from "../../images/menu.jpg";
import menuFoodCover from "../../images/food-menu1.jpg";

const MENU_COVERS: Record<CafeMenuType, string> = { food: menuFoodCover.src, drinks: menuCover.src };

const MAX_MENU_SIZE = 20 * 1024 * 1024;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_GALLERY_FILES = 20;
const GALLERY_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MENUS: { type: CafeMenuType; title: string; label: string }[] = [
  { type: "food", title: "Food menu", label: "food menu" },
  { type: "drinks", title: "Drinks menu", label: "drinks menu" },
];

function getImageUrl(image: CafeGalleryImage) {
  return image.imageUrl || image.url || "";
}

function MenuCard({
  menus,
  onSaved,
  onError,
}: {
  menus: CafeMenu[];
  onSaved: (menu: CafeMenu) => void;
  onError: (message: string) => void;
}) {
  const [type, setType] = useState<CafeMenuType>("food");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [fixedType, setFixedType] = useState(false);
  const { label } = MENUS.find((menu) => menu.type === type) ?? MENUS[0];
  const url = getCafeMenuPdfUrl(menus, type);

  // `forType` is set when the file was picked from a specific menu's image; otherwise the modal asks which menu.
  const choose = (forType?: CafeMenuType): UploadProps["beforeUpload"] => (picked) => {
    if (picked.type !== "application/pdf" && !picked.name.toLowerCase().endsWith(".pdf")) {
      onError("Choose a PDF file for the menu.");
    } else if (picked.size > MAX_MENU_SIZE) {
      onError("The menu PDF must be 20 MB or smaller.");
    } else {
      onError("");
      setType(forType ?? MENUS.find((menu) => !getCafeMenuPdfUrl(menus, menu.type))?.type ?? "food");
      setFixedType(Boolean(forType));
      setFile(picked);
    }
    return Upload.LIST_IGNORE;
  };

  async function save() {
    if (!file) return;
    setBusy(true);
    onError("");
    try {
      const result = url ? await adminApi.cafe.menu.replace(type, file) : await adminApi.cafe.menu.upload(type, file);
      onSaved({ ...result.data, id: result.data.id || type });
      setFile(null);
    } catch (reason) {
      onError(reason instanceof Error ? reason.message : `Unable to upload the ${label}.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      className="adm-antd-card"
      title="Cafe menu"
      variant="borderless"
    >
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        {MENUS.map((menu) => {
          const menuUrl = safeExternalUrl(getCafeMenuPdfUrl(menus, menu.type));
          return (
            <div key={menu.type} style={{ width: 310, maxWidth: "100%" }}>
              <div className="cafe-menu-slot">
                {menuUrl ? (
                  <div className="cafe-menu-card">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={MENU_COVERS[menu.type]} alt={`${menu.title} cover`} />
                  </div>
                ) : (
                  <div
                    style={{ width: "100%", aspectRatio: "310 / 284", display: "grid", placeItems: "center", background: "#fafafa", border: "1px dashed #d9d9d9" }}
                  >
                    <Typography.Text type="secondary">Not uploaded</Typography.Text>
                  </div>
                )}
                <div className="cafe-menu-actions">
                  {menuUrl && (
                    <Button href={menuUrl} target="_blank" rel="noopener noreferrer" icon={<EyeOutlined />}>View menu</Button>
                  )}
                  <Upload accept="application/pdf,.pdf" showUploadList={false} beforeUpload={choose(menu.type)}>
                    <Button type="primary" icon={<UploadOutlined />}>{menuUrl ? "Replace menu" : "Upload menu"}</Button>
                  </Upload>
                </div>
              </div>
              <Typography.Text strong style={{ display: "block", marginTop: 8 }}>{menu.title}</Typography.Text>
            </div>
          );
        })}
      </div>
<Modal
  title="Choose the menu"
  open={Boolean(file)}
  onCancel={() => !busy && setFile(null)}
  onOk={() => void save()}
  okText="Upload Menu"
  confirmLoading={busy}
  destroyOnHidden
>
  <Typography.Paragraph type="secondary">{file?.name}</Typography.Paragraph>

  {fixedType ? (
    <Typography.Text strong>{MENUS.find((menu) => menu.type === type)?.title}</Typography.Text>
  ) : (
    <Radio.Group
      value={type}
      onChange={(event) => setType(event.target.value as CafeMenuType)}
    >
      <Space orientation="vertical">
        {MENUS.map((menu) => (
          <Radio key={menu.type} value={menu.type}>
            {menu.title}
          </Radio>
        ))}
      </Space>
    </Radio.Group>
  )}

  {url && (
    <Typography.Paragraph type="warning" style={{ marginTop: 12 }}>
      This will replace the current {label}.
    </Typography.Paragraph>
  )}
</Modal>
    </Card>
  );
}

export function CafeManagement() {
  const [menus, setMenus] = useState<CafeMenu[]>([]);
  const [gallery, setGallery] = useState<CafeGalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [galleryBusy, setGalleryBusy] = useState(false);
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function loadCafeData() {
    setLoading(true);
    setError("");
    return fetchCafeData();
  }

  // Sets state only after the requests settle, so it is safe to call from the mount effect
  // (loading starts as true).
  async function fetchCafeData() {
    try {
      const [menuResult, galleryResult] = await Promise.all([
        adminApi.cafe.menu.get(),
        adminApi.cafe.gallery.list(),
      ]);
      setMenus(menuResult.data);
      setGallery(galleryResult.data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load cafe content.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchCafeData();
  }, []);

  // Called once per picked file; the whole batch is validated and uploaded on the last call.
  const chooseGalleryImage: UploadProps["beforeUpload"] = (file, picked) => {
    if (picked.indexOf(file) !== picked.length - 1) return Upload.LIST_IGNORE;
    const valid = picked.filter((item) => GALLERY_TYPES.includes(item.type) && item.size <= MAX_IMAGE_SIZE);
    if (valid.length < picked.length) {
      setError("Some files were skipped: gallery images must be JPEG, PNG, WebP or GIF and 10 MB or smaller.");
    } else {
      setError("");
    }
    if (valid.length > MAX_GALLERY_FILES) {
      setError(`You can upload up to ${MAX_GALLERY_FILES} images at a time.`);
    } else if (valid.length) {
      void uploadGalleryImages(valid);
    }
    return Upload.LIST_IGNORE;
  };

  // The server stores new uploads as drafts (private).
  async function uploadGalleryImages(files: File[]) {
    setGalleryBusy(true);
    setNotice("");
    try {
      const result = await adminApi.cafe.gallery.upload(files);
      setNotice(`${result.data.length} image${result.data.length === 1 ? "" : "s"} uploaded (private).`);
      await loadCafeData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to upload gallery images.");
    } finally {
      setGalleryBusy(false);
    }
  }

  async function setPublic(id: string, isPublic: boolean) {
    const status = isPublic ? "approved" : "draft";
    setError("");
    setNotice("");
    setBusyIds((current) => [...current, id]);
    try {
      await adminApi.cafe.gallery.setStatus([id], status);
      setGallery((current) => current.map((image) => (image.id === id ? { ...image, status } : image)));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update the gallery image.");
    } finally {
      setBusyIds((current) => current.filter((value) => value !== id));
    }
  }

  async function removeImage(id: string) {
    setError("");
    setNotice("");
    setBusyIds((current) => [...current, id]);
    try {
      await adminApi.cafe.gallery.remove(id);
      setGallery((current) => current.filter((image) => image.id !== id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete the gallery image.");
    } finally {
      setBusyIds((current) => current.filter((value) => value !== id));
    }
  }

  function onMenuSaved(menu: CafeMenu) {
    setMenus((current) => [...current.filter((item) => item.id !== menu.id), menu]);
    setNotice("Cafe menu saved.");
  }

  return (
    <>
      <AdminPageHeader
        title="Cafe"
        description="Manage the cafe menus and gallery images."
        action={<Button icon={<UploadOutlined />} onClick={() => void loadCafeData()} loading={loading}>Refresh</Button>}
      />
      <AdminFeedback error={error} notice={notice} />

      <MenuCard
        menus={menus}
        onSaved={onMenuSaved}
        onError={(message) => {
          setError(message);
          if (message) setNotice("");
        }}
      />

      <Card
        className="adm-antd-card"
        title="Cafe gallery"
        variant="borderless"
        style={{ marginTop: 24 }}
        extra={
          <Upload accept={GALLERY_TYPES.join(",")} multiple showUploadList={false} beforeUpload={chooseGalleryImage}>
            <Button type="primary" icon={<UploadOutlined />} loading={galleryBusy}>Upload images</Button>
          </Upload>
        }
      >
        {loading ? (
          <Typography.Text type="secondary">Loading gallery…</Typography.Text>
        ) : gallery.length ? (
          <div className="adm-cafe-gallery">
            {gallery.map((image, index) => (
              <Card
                key={image.id}
                size="small"
                cover={<Image src={getImageUrl(image)} alt={image.alt || `Cafe gallery image ${index + 1}`} />}
              >
                <Space style={{ justifyContent: "space-between", width: "100%" }}>
                  <Checkbox
                    checked={image.status === "approved"}
                    disabled={busyIds.includes(image.id)}
                    onChange={(event) => void setPublic(image.id, event.target.checked)}
                  >
                    Public
                  </Checkbox>
                  <Popconfirm title="Delete this image?" onConfirm={() => void removeImage(image.id)} okText="Delete" okButtonProps={{ danger: true }}>
                    <Button danger size="small" icon={<DeleteOutlined />} disabled={busyIds.includes(image.id)} aria-label={`Delete cafe gallery image ${index + 1}`} />
                  </Popconfirm>
                </Space>
              </Card>
            ))}
          </div>
        ) : (
          <Typography.Text type="secondary">No gallery images yet.</Typography.Text>
        )}
      </Card>
    </>
  );
}
