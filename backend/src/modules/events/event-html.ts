import sanitizeHtml from "sanitize-html";

export function cleanEventHtml(value: string) {
  return sanitizeHtml(value, {
    allowedTags: [
      "p",
      "div",
      "br",
      "h2",
      "h3",
      "h4",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "span",
      "ul",
      "ol",
      "li",
    ],
    allowedAttributes: { "*": ["style"] },
    allowedStyles: {
      "*": {
        color: [
          /^#[0-9a-f]{3,8}$/i,
          /^rgb\(\s*\d{1,3},\s*\d{1,3},\s*\d{1,3}\s*\)$/,
        ],
        "font-weight": [/^(normal|bold|[1-9]00)$/],
        "font-style": [/^(normal|italic)$/],
        "text-decoration": [/^(underline|line-through|none)$/],
        "text-decoration-line": [/^(underline|line-through|none)$/],
        "text-align": [/^(left|center|right)$/],
        "font-size": [/^(12|14|16|18|20|24|28|32)px$/],
      },
    },
    transformTags: {
      font: (_tag, attrs) => ({
        tagName: "span",
        attribs: {
          style: /^#[0-9a-f]{3,8}$/i.test(attrs.color || "")
            ? `color:${attrs.color}`
            : "",
        },
      }),
    },
  });
}
