"use client";

import { useRef, useState } from "react";
import { Alert, Upload } from "antd";
import type { UploadFile, UploadProps } from "antd";
import { InboxOutlined } from "@ant-design/icons";

type UploadOptions = Parameters<NonNullable<UploadProps["customRequest"]>>[0];

export function GalleryDropzone({
  disabled,
  onUploadingChange,
  onFiles,
}: {
  disabled?: boolean;
  onUploadingChange?: (uploading: boolean) => void;
  onFiles: (urls: string[]) => void;
}) {
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [error, setError] = useState("");
  const activeUploads = useRef(0);

  function changeActiveUploads(delta: number) {
    activeUploads.current = Math.max(0, activeUploads.current + delta);
    onUploadingChange?.(activeUploads.current > 0);
  }

  const beforeUpload: NonNullable<UploadProps["beforeUpload"]> = (file) => {
    if (!file.type.startsWith("image/")) {
      setError("Choose image files only.");
      return Upload.LIST_IGNORE;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Images must be 10 MB or smaller.");
      return Upload.LIST_IGNORE;
    }
    if (!process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || !process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET) {
      setError("Image upload is not configured. Set the Cloudinary cloud name and upload preset.");
      return Upload.LIST_IGNORE;
    }
    setError("");
    return true;
  };

  const customRequest: NonNullable<UploadProps["customRequest"]> = (options) => {
    const upload = async (uploadOptions: UploadOptions) => {
      const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
      const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
      if (!cloudName || !uploadPreset) throw new Error("Image upload is not configured.");
      if (!(uploadOptions.file instanceof File)) throw new Error("Choose a valid image file.");

      const body = new FormData();
      body.append("file", uploadOptions.file);
      body.append("upload_preset", uploadPreset);
      const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
        method: "POST",
        body,
      });
      const payload: unknown = await response.json();
      const url = payload && typeof payload === "object" && "secure_url" in payload && typeof payload.secure_url === "string"
        ? payload.secure_url
        : "";
      const cloudinaryError = payload && typeof payload === "object" && "error" in payload
        && payload.error && typeof payload.error === "object" && "message" in payload.error
        && typeof payload.error.message === "string" ? payload.error.message : "";
      if (!response.ok || !url) throw new Error(cloudinaryError || "Cloudinary did not return an image URL.");
      onFiles([url]);
      uploadOptions.onSuccess?.(payload);
    };

    changeActiveUploads(1);
    void upload(options).catch((reason: unknown) => {
      const uploadError = reason instanceof Error ? reason : new Error("Unable to upload image.");
      setError(uploadError.message);
      options.onError?.(uploadError);
    }).finally(() => changeActiveUploads(-1));
  };

  return <>
    <Upload.Dragger
      accept="image/*"
      multiple
      fileList={fileList}
      disabled={disabled}
      beforeUpload={beforeUpload}
      customRequest={customRequest}
      onChange={({ fileList: nextFileList }) => setFileList(nextFileList)}
      onRemove={(file) => {
        setFileList((current) => current.filter((item) => item.uid !== file.uid));
        return true;
      }}
    >
      <p className="ant-upload-drag-icon"><InboxOutlined /></p>
      <p className="ant-upload-text">Click or drag gallery images here to upload</p>
      <p className="ant-upload-hint">Upload multiple images. Maximum 10 MB per image.</p>
    </Upload.Dragger>
    {error && <Alert type="error" showIcon title={error} style={{ marginTop: 8 }} />}
  </>;
}
