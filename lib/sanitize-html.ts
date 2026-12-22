// lib/sanitize-html.ts
// Nettoie le HTML saisi dans l'administration avant de l'afficher : garde la mise
// en forme, retire scripts, attributs on*, liens javascript: et iframes inconnues.
import sanitize from "sanitize-html";

const color = [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s,.%/]+\)$/i, /^[a-z]+$/i];
const size = [/^-?\d+(\.\d+)?(px|em|rem|%|pt|vw|vh)?$/, /^auto$/];

const OPTIONS: sanitize.IOptions = {
  allowedTags: [
    ...sanitize.defaults.allowedTags,
    "img", "video", "audio", "source", "iframe", "del", "ins", "details", "summary",
  ],
  allowedAttributes: {
    "*": ["class", "id", "title", "lang", "dir", "style", "align"],
    a: ["href", "name", "target", "rel"],
    img: ["src", "srcset", "sizes", "alt", "width", "height", "loading"],
    video: ["src", "poster", "controls", "width", "height", "muted", "loop", "playsinline", "preload"],
    audio: ["src", "controls", "preload"],
    source: ["src", "type"],
    iframe: ["src", "width", "height", "allow", "allowfullscreen", "frameborder", "loading"],
    td: ["colspan", "rowspan"],
    th: ["colspan", "rowspan", "scope"],
    ol: ["start", "type"],
  },
  allowedStyles: {
    "*": {
      color,
      "background-color": color,
      "text-align": [/^(left|right|center|justify)$/],
      "font-weight": [/^(normal|bold|bolder|lighter|\d{3})$/],
      "font-style": [/^(normal|italic)$/],
      "text-decoration": [/^(none|underline|line-through)$/],
      "font-size": size,
      "line-height": size,
      width: size,
      height: size,
      "max-width": size,
      margin: size,
      "margin-left": size,
      "margin-right": size,
      "margin-top": size,
      "margin-bottom": size,
      padding: size,
    },
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["http", "https", "data"] },
  allowedIframeHostnames: [
    "www.youtube.com", "youtube.com", "www.youtube-nocookie.com",
    "player.vimeo.com", "www.facebook.com", "www.dailymotion.com",
  ],
  allowIframeRelativeUrls: false,
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: attribs.target === "_blank" ? { ...attribs, rel: "noopener noreferrer" } : attribs,
    }),
  },
};

export function cleanHtml(html: string | null | undefined): string {
  return html ? sanitize(html, OPTIONS) : "";
}
