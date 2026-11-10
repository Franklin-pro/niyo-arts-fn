"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  Checkbox,
  Image,
  Popconfirm,
  Segmented,
  Space,
  Tabs,
  Tag,
  Typography,
  Upload,
} from "antd";
import type { UploadFile, UploadProps } from "antd";
import { CheckOutlined, DeleteOutlined, InboxOutlined, RollbackOutlined, UploadOutlined } from "@ant-design/icons";
import { AdminFeedback, AdminPageHeader } from "@/features/admin/admin-shared";
import { adminApi, getCafeMenuPdfUrl } from "@/services/api";
import { safeExternalUrl } from "@/lib/safe-url";
import type { CafeGalleryImage, CafeMenu, CafeMenuType } from "@/services/api";

const MAX_MENU_SIZE = 20 * 1024 * 1024;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_GALLERY_FILES = 20;
const GALLERY_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MENUS: { type: CafeMenuType; title: string; label: string }[] = [
  { type: "food", title: "Food menu", label: "food menu" },
  { type: "drinks", title: "Drinks menu", label: "drinks menu" },
];

type GalleryTab = "draft" | "approved";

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
  const { label } = MENUS.find((menu) => menu.type === type) ?? MENUS[0];
  const [file, setFile] = useState<File | null>(null);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [busy, setBusy] = useState(false);
  const url = getCafeMenuPdfUrl(menus, type);

  const choose: UploadProps["beforeUpload"] = (picked) => {
    if (picked.type !== "application/pdf" && !picked.name.toLowerCase().endsWith(".pdf")) {
      onError(`Choose a PDF file for the ${label}.`);
      return Upload.LIST_IGNORE;
    }
    if (picked.size > MAX_MENU_SIZE) {
      onError(`The ${label} PDF must be 20 MB or smaller.`);
      return Upload.LIST_IGNORE;
    }
    onError("");
    setFile(picked);
    return false;
  };

  async function save() {
    if (!file) return;
    setBusy(true);
    onError("");
    try {
      const result = url ? await adminApi.cafe.menu.replace(type, file) : await adminApi.cafe.menu.upload(type, file);
      onSaved({ ...result.data, id: result.data.id || type });
      setFile(null);
      setFileList([]);
    } catch (reason) {
      onError(reason instanceof Error ? reason.message : `Unable to upload the ${label}.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="adm-antd-card" title="Cafe menu" variant="borderless">
      <Segmented<CafeMenuType>
        style={{ marginBottom: 16 }}
        value={type}
        onChange={setType}
        disabled={busy}
        options={MENUS.map((menu) => ({ value: menu.type, label: menu.title }))}
      />
      {safeExternalUrl(url) ? (
        <Typography.Paragraph>
          Current menu: <a href={safeExternalUrl(url) ?? undefined} target="_blank" rel="noopener noreferrer">Open {label} PDF</a>
        </Typography.Paragraph>
      ) : (
        <Typography.Paragraph type="secondary">No {label} PDF has been uploaded.</Typography.Paragraph>
      )}
      <Space orientation="vertical" style={{ width: "100%" }}>
        <Upload
          accept="application/pdf,.pdf"
          maxCount={1}
          fileList={fileList}
          beforeUpload={choose}
          onChange={({ fileList: next }) => setFileList(next)}
          onRemove={() => {
            setFile(null);
            return true;
          }}
        >
          <Button icon={<InboxOutlined />}>Add {label} PDF</Button>
        </Upload>
        <Button type="primary" onClick={() => void save()} disabled={!file} loading={busy}>
          {url ? `Replace ${label}` : `Upload ${label}`}
        </Button>
      </Space>
    </Card>
  );
}

export function CafeManagement() {
  const [menus, setMenus] = useState<CafeMenu[]>([]);
  const [gallery, setGallery] = useState<CafeGalleryImage[]>([]);
  const [galleryFiles, setGalleryFiles] = useState<UploadFile[]>([]);
  const [tab, setTab] = useState<GalleryTab>("draft");
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [galleryBusy, setGalleryBusy] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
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
      setSelected([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load cafe content.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchCafeData();
  }, []);

  const drafts = useMemo(() => gallery.filter((image) => image.status !== "approved"), [gallery]);
  const approved = useMemo(() => gallery.filter((image) => image.status === "approved"), [gallery]);
  const visible = tab === "draft" ? drafts : approved;

  const chooseGalleryImage: UploadProps["beforeUpload"] = (file, picked) => {
    if (!GALLERY_TYPES.includes(file.type)) {
      setError("Gallery images must be JPEG, PNG, WebP or GIF.");
      return Upload.LIST_IGNORE;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError("Gallery images must be 10 MB or smaller.");
      return Upload.LIST_IGNORE;
    }
    if (galleryFiles.length + picked.indexOf(file) + 1 > MAX_GALLERY_FILES) {
      setError(`You can upload up to ${MAX_GALLERY_FILES} images at a time.`);
      return Upload.LIST_IGNORE;
    }
    setError("");
    return false;
  };

  async function uploadGalleryImages() {
    const files = galleryFiles.map((item) => item.originFileObj).filter((file): file is NonNullable<typeof file> => Boolean(file));
    if (!files.length) return;
    setGalleryBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await adminApi.cafe.gallery.upload(files as File[]);
      setGalleryFiles([]);
      setNotice(`${result.data.length} image${result.data.length === 1 ? "" : "s"} uploaded as drafts.`);
      setTab("draft");
      await loadCafeData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to upload gallery images.");
    } finally {
      setGalleryBusy(false);
    }
  }

  async function changeStatus(status: "approved" | "draft") {
    if (!selected.length) return;
    setBulkBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await adminApi.cafe.gallery.setStatus(selected, status);
      setGallery((current) => current.map((image) => (selected.includes(image.id) ? { ...image, status } : image)));
      setSelected([]);
      setNotice(`${result.data.updated} image${result.data.updated === 1 ? "" : "s"} ${status === "approved" ? "approved" : "moved to draft"}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update gallery images.");
    } finally {
      setBulkBusy(false);
    }
  }

  async function removeSelected() {
    if (!selected.length) return;
    setBulkBusy(true);
    setError("");
    setNotice("");
    const removed: string[] = [];
    try {
      for (const id of selected) {
        await adminApi.cafe.gallery.remove(id);
        removed.push(id);
      }
      setNotice(`${removed.length} image${removed.length === 1 ? "" : "s"} deleted.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete gallery images.");
    } finally {
      setGallery((current) => current.filter((image) => !removed.includes(image.id)));
      setSelected((current) => current.filter((id) => !removed.includes(id)));
      setBulkBusy(false);
    }
  }

  function toggle(id: string, checked: boolean) {
    setSelected((current) => (checked ? [...current, id] : current.filter((value) => value !== id)));
  }

  function onMenuSaved(menu: CafeMenu) {
    setMenus((current) => [...current.filter((item) => item.id !== menu.id), menu]);
    setNotice("Cafe menu saved.");
  }

  const allVisibleSelected = visible.length > 0 && visible.every((image) => selected.includes(image.id));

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

      <Card className="adm-antd-card" title="Cafe gallery" variant="borderless" style={{ marginTop: 24 }}>
        <Space orientation="vertical" style={{ width: "100%", marginBottom: 24 }}>
          <Upload
            accept={GALLERY_TYPES.join(",")}
            multiple
            listType="picture-card"
            maxCount={MAX_GALLERY_FILES}
            fileList={galleryFiles}
            beforeUpload={chooseGalleryImage}
            onChange={({ fileList }) => setGalleryFiles(fileList)}
          >
            <div>
              <InboxOutlined />
              <div>Choose images</div>
            </div>
          </Upload>
          <Button type="primary" onClick={() => void uploadGalleryImages()} disabled={!galleryFiles.length} loading={galleryBusy}>
            Upload {galleryFiles.length || ""} {galleryFiles.length === 1 ? "image" : "images"} as drafts
          </Button>
        </Space>

        <Tabs
          activeKey={tab}
          onChange={(key) => {
            setTab(key as GalleryTab);
            setSelected([]);
          }}
          items={[
            { key: "draft", label: `Draft (${drafts.length})` },
            { key: "approved", label: `Approved (${approved.length})` },
          ]}
        />

        {visible.length > 0 && (
          <Space wrap style={{ marginBottom: 16 }}>
            <Checkbox
              checked={allVisibleSelected}
              indeterminate={selected.length > 0 && !allVisibleSelected}
              onChange={(event) => setSelected(event.target.checked ? visible.map((image) => image.id) : [])}
            >
              Select all
            </Checkbox>
            {tab === "draft" ? (
              <Button type="primary" icon={<CheckOutlined />} disabled={!selected.length} loading={bulkBusy} onClick={() => void changeStatus("approved")}>
                Approve selected
              </Button>
            ) : (
              <Button icon={<RollbackOutlined />} disabled={!selected.length} loading={bulkBusy} onClick={() => void changeStatus("draft")}>
                Move to draft
              </Button>
            )}
            <Popconfirm
              title={`Delete ${selected.length} selected image${selected.length === 1 ? "" : "s"}?`}
              onConfirm={() => void removeSelected()}
              okText="Delete"
              okButtonProps={{ danger: true }}
              disabled={!selected.length}
            >
              <Button danger icon={<DeleteOutlined />} disabled={!selected.length} loading={bulkBusy}>Delete</Button>
            </Popconfirm>
          </Space>
        )}

        {loading ? (
          <Typography.Text type="secondary">Loading gallery…</Typography.Text>
        ) : visible.length ? (
          <div className="adm-cafe-gallery">
            {visible.map((image, index) => (
              <Card
                key={image.id}
                size="small"
                cover={<Image src={getImageUrl(image)} alt={image.alt || `Cafe gallery image ${index + 1}`} />}
              >
                <Space>
                  <Checkbox
                    checked={selected.includes(image.id)}
                    onChange={(event) => toggle(image.id, event.target.checked)}
                    aria-label={`Select cafe gallery image ${index + 1}`}
                  />
                  {image.status !== "approved" ? <Tag color="orange">Draft</Tag> : <Tag color="green">Approved</Tag>}
                </Space>
              </Card>
            ))}
          </div>
        ) : (
          <Typography.Text type="secondary">
            {tab === "draft" ? "No draft images." : "No approved images."}
          </Typography.Text>
        )}
      </Card>
    </>
  );
}
