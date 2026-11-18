"use client";

import { useEffect, useRef } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { sanitizeProductDescription } from "@/lib/product-description";

type ProductDescriptionEditorProps = {
  value?: string;
  onChange?: (value: string) => void;
};

export function ProductDescriptionEditor({ value = "", onChange }: ProductDescriptionEditorProps) {
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const editor = useEditor({
    extensions: [StarterKit],
    content: sanitizeProductDescription(value),
    immediatelyRender: false,
    onUpdate: ({ editor: currentEditor }) => {
      onChangeRef.current?.(currentEditor.isEmpty ? "" : currentEditor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    const safeValue = sanitizeProductDescription(value);
    if (editor.getHTML() !== safeValue) {
      editor.commands.setContent(safeValue, { emitUpdate: false });
    }
  }, [editor, value]);

  const active = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => ({
      bold: currentEditor?.isActive("bold") ?? false,
      italic: currentEditor?.isActive("italic") ?? false,
      strike: currentEditor?.isActive("strike") ?? false,
      underline: currentEditor?.isActive("underline") ?? false,
      bulletList: currentEditor?.isActive("bulletList") ?? false,
      orderedList: currentEditor?.isActive("orderedList") ?? false,
    }),
  });

  const formatButtons = [
    { label: "Bold", text: "B", active: active?.bold, run: () => editor?.chain().focus().toggleBold().run() },
    { label: "Italic", text: "I", active: active?.italic, run: () => editor?.chain().focus().toggleItalic().run() },
    { label: "Underline", text: "U", active: active?.underline, run: () => editor?.chain().focus().toggleUnderline().run() },
    { label: "Strikethrough", text: "S", active: active?.strike, run: () => editor?.chain().focus().toggleStrike().run() },
    { label: "Bulleted list", text: "• List", active: active?.bulletList, run: () => editor?.chain().focus().toggleBulletList().run() },
    { label: "Numbered list", text: "1. List", active: active?.orderedList, run: () => editor?.chain().focus().toggleOrderedList().run() },
  ];

  return (
    <div className="product-description-editor">
      <div className="product-description-toolbar" role="toolbar" aria-label="Description formatting">
        {formatButtons.map((button) => (
          <button
            key={button.label}
            type="button"
            title={button.label}
            aria-label={button.label}
            aria-pressed={button.active}
            disabled={!editor}
            className={button.active ? "is-active" : ""}
            onMouseDown={(event) => event.preventDefault()}
            onClick={button.run}
          >
            {button.text}
          </button>
        ))}
      </div>
      <EditorContent editor={editor} aria-label="Description" />
    </div>
  );
}
