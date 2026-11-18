import sanitizeHtml from "sanitize-html";

const PRODUCT_DESCRIPTION_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li"],
  allowedAttributes: {},
  allowedSchemes: ["http", "https", "mailto"],
  allowProtocolRelative: false,
};

export function sanitizeProductDescription(description: string) {
  return sanitizeHtml(description, PRODUCT_DESCRIPTION_OPTIONS);
}
