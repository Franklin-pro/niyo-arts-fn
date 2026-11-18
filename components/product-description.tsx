import { sanitizeProductDescription } from "@/lib/product-description";

export function ProductDescription({ description, className }: { description: string; className: string }) {
  return (
    <div
      className={`rich-description ${className}`}
      dangerouslySetInnerHTML={{ __html: sanitizeProductDescription(description) }}
    />
  );
}
