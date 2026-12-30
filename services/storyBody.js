import sanitizeHtml from "sanitize-html";

// Plain text, including poetry, is kept exactly as authored. Quill rich text is sanitized.
export function isRichStoryBody(body) {
  return typeof body === "string" && /^\s*<(?:p|div|h[1-6]|blockquote|pre|ol|ul|img)\b/i.test(body);
}
export function cleanStoryBody(body) {
  if (!isRichStoryBody(body)) return body;
  return sanitizeHtml(body, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "s", "u", "span"],
    allowedAttributes: { a: ["href", "target", "rel"], img: ["src","alt","width","height"], "*": ["class"] },
    allowedClasses: { "*": ["ql-*"] },
    allowedSchemes: ["http","https","mailto"],
    allowedSchemesByTag: { img: ["http","https","data"] },
    transformTags: {
      img: (name, attrs) => {
        if (attrs.src?.startsWith("data:") && !/^data:image\/(?:png|jpeg|gif|webp);base64,/i.test(attrs.src)) delete attrs.src;
        return { tagName: name, attribs: attrs };
      }
    }
  });
}
