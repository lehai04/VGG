"use client";
import { useEffect, useRef } from "react";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  RemoveFormatting,
} from "lucide-react";
import styles from "./event-builder.module.css";

function safePaste(value: string) {
  const doc = new DOMParser().parseFromString(value, "text/html");
  doc
    .querySelectorAll("script,style,iframe,object,embed,form,svg,math,img")
    .forEach((node) => node.remove());
  const allowed = new Set([
    "P",
    "DIV",
    "BR",
    "STRONG",
    "B",
    "EM",
    "I",
    "U",
    "S",
    "SPAN",
    "UL",
    "OL",
    "LI",
  ]);
  for (const node of Array.from(doc.body.querySelectorAll("*"))) {
    if (!allowed.has(node.tagName)) {
      node.replaceWith(...Array.from(node.childNodes));
      continue;
    }
    const html = node as HTMLElement;
    const css = html.style;
    const kept = [
      "color",
      "font-weight",
      "font-style",
      "text-decoration",
      "text-decoration-line",
      "text-align",
      "font-size",
    ]
      .map((key) => [key, css.getPropertyValue(key)])
      .filter(([, value]) => value && !/url|expression|var\(/i.test(value));
    Array.from(node.attributes).forEach((attr) =>
      node.removeAttribute(attr.name),
    );
    kept.forEach(([key, value]) => html.style.setProperty(key, value));
  }
  return doc.body.innerHTML;
}

export function EventRichTextEditor({
  value,
  onChange,
  label,
  compact = false,
}: {
  value: string;
  onChange: (html: string) => void;
  label: string;
  compact?: boolean;
}) {
  const editor = useRef<HTMLDivElement>(null);
  const range = useRef<Range | null>(null);
  const coloredSpan = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (editor.current && editor.current.innerHTML !== value)
      editor.current.innerHTML = value;
  }, [value]);
  function remember() {
    const selection = window.getSelection();
    if (selection?.rangeCount && editor.current?.contains(selection.anchorNode))
      range.current = selection.getRangeAt(0).cloneRange();
  }
  function restore(expandCollapsed = false) {
    const root = editor.current;
    if (!root) return;
    root.focus();
    const selection = window.getSelection();
    let selected =
      range.current && root.contains(range.current.commonAncestorContainer)
        ? range.current.cloneRange()
        : null;
    // Color and weight apply to this whole editor when no text is highlighted.
    // Restore the saved range after the native color picker takes focus.
    if (expandCollapsed && (!selected || selected.collapsed)) {
      selected = document.createRange();
      selected.selectNodeContents(root);
    }
    if (selected) {
      selection?.removeAllRanges();
      selection?.addRange(selected);
    }
  }
  function run(command: string, argument?: string) {
    restore(
      ["foreColor", "bold", "italic", "underline", "removeFormat"].includes(
        command,
      ),
    );
    document.execCommand("styleWithCSS", false, "true");
    document.execCommand(command, false, argument);
    remember();
    onChange(editor.current?.innerHTML || "");
  }
  function color(value: string) {
    const root = editor.current;
    if (!root) return;
    const selected =
      range.current && root.contains(range.current.commonAncestorContainer)
        ? range.current.cloneRange()
        : document.createRange();
    if (
      !range.current ||
      !root.contains(selected.commonAncestorContainer) ||
      selected.collapsed
    )
      selected.selectNodeContents(root);
    if (selected.collapsed) {
      run("foreColor", value);
      return;
    }
    const previous = coloredSpan.current;
    if (
      previous &&
      root.contains(previous) &&
      selected.startContainer === previous &&
      selected.endContainer === previous &&
      selected.startOffset === 0 &&
      selected.endOffset === previous.childNodes.length
    ) {
      previous.style.color = value;
    } else {
      const content = selected.extractContents();
      content.querySelectorAll<HTMLElement>("*").forEach((node) => {
        node.style.removeProperty("color");
        node.removeAttribute("color");
      });
      const span = document.createElement("span");
      span.style.color = value;
      span.append(content);
      selected.insertNode(span);
      selected.selectNodeContents(span);
      coloredSpan.current = span;
    }
    // Keep focus in the native picker so dragging its controls previews every color.
    range.current = selected.cloneRange();
    onChange(root.innerHTML);
  }
  function weight(value: string) {
    restore(true);
    const selection = window.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return;
    const selected = selection.getRangeAt(0);
    const span = document.createElement("span");
    span.style.fontWeight = value;
    const content = selected.extractContents();
    content
      .querySelectorAll("b,strong")
      .forEach((node) => node.replaceWith(...Array.from(node.childNodes)));
    content
      .querySelectorAll<HTMLElement>("*")
      .forEach((node) => node.style.removeProperty("font-weight"));
    span.append(content);
    selected.insertNode(span);
    selected.selectNodeContents(span);
    selection.removeAllRanges();
    selection.addRange(selected);
    remember();
    onChange(editor.current?.innerHTML || "");
  }
  const commands = [
    ["bold", "In đậm", Bold],
    ["italic", "In nghiêng", Italic],
    ["underline", "Gạch chân", Underline],
    ["insertUnorderedList", "Danh sách dấu chấm", List],
    ["insertOrderedList", "Danh sách số", ListOrdered],
    ["removeFormat", "Xóa định dạng", RemoveFormatting],
  ] as const;
  return (
    <div className={styles.richEditor}>
      <div
        className={styles.richToolbar}
        role="toolbar"
        aria-label={`Định dạng ${label}`}
      >
        {commands.map(([command, title, Icon]) => (
          <button
            key={command}
            type="button"
            title={title}
            aria-label={title}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(command)}
          >
            <Icon size={15} />
          </button>
        ))}
        <label
          className={styles.colorControl}
          title="Đổi màu phần chữ đã bôi đen; nếu chưa bôi đen sẽ đổi màu cả ô"
        >
          <span>Màu</span>
          <input
            type="color"
            defaultValue="#192b49"
            aria-label={`Màu chữ ${label}`}
            onMouseDown={remember}
            onInput={(e) => color(e.currentTarget.value)}
            onChange={(e) => color(e.target.value)}
          />
        </label>
        <select
          aria-label={`Độ đậm chữ ${label}`}
          defaultValue="400"
          onMouseDown={remember}
          onChange={(e) => weight(e.target.value)}
        >
          <option value="300">Nhạt</option>
          <option value="400">Thường</option>
          <option value="500">Vừa</option>
          <option value="600">Đậm vừa</option>
          <option value="700">Đậm</option>
        </select>
      </div>
      <div
        ref={editor}
        className={`${styles.richCanvas} ${compact ? styles.compactRich : ""}`}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label={label}
        aria-multiline="true"
        onInput={() => {
          remember();
          onChange(editor.current?.innerHTML || "");
        }}
        onKeyUp={remember}
        onMouseUp={remember}
        onBlur={remember}
        onDrop={(e) => {
          e.preventDefault();
          run("insertText", e.dataTransfer.getData("text/plain"));
        }}
        onPaste={(e) => {
          e.preventDefault();
          const html = e.clipboardData.getData("text/html");
          if (html) run("insertHTML", safePaste(html));
          else run("insertText", e.clipboardData.getData("text/plain"));
        }}
      />
    </div>
  );
}
