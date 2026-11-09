import type { AdminEventInput } from "./api";

// Matches the backend limit on gallery photos per event request.
export const MAX_EVENT_GALLERY_FILES = 10;

// Builds the multipart body for an event create/update that includes gallery photos.
// Text fields are sent as strings; fields left undefined are skipped. Each photo is
// appended under "images", the field name the backend reads.
export function buildEventFormData(input: Partial<AdminEventInput>, gallery: File[]): FormData {
  const body = new FormData();
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) body.append(key, value);
  }
  for (const file of gallery) body.append("images", file);
  return body;
}
