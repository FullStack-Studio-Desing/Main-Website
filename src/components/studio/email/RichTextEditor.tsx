"use client";

import { useEffect, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic, Link2, List, ListOrdered, Redo2, Undo2, Unlink, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Email body editor: paragraphs, bold, italic, lists, links. Reports HTML on every change. */
export function RichTextEditor({
  initialHtml = "",
  onChange,
  resetKey,
  placeholder = "Write your email…",
  minHeight = 220,
}: {
  initialHtml?: string;
  onChange: (html: string) => void;
  /** Change it to clear the editor (e.g. after a reply is sent). */
  resetKey?: number;
  placeholder?: string;
  minHeight?: number;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: false,
        codeBlock: false,
        code: false,
        horizontalRule: false,
        blockquote: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
    ],
    content: initialHtml,
    editorProps: {
      attributes: {
        class:
          "prose-email min-w-0 px-3.5 py-3 text-[15px] leading-relaxed outline-none [&_a]:text-primary [&_a]:underline [&_li]:my-0.5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-2 first:[&_p]:mt-0 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6",
        "aria-label": "Email body",
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.isEmpty ? "" : current.getHTML()),
  });

  useEffect(() => {
    if (!editor || resetKey === undefined || resetKey === 0) return;
    editor.commands.clearContent(true);
  }, [editor, resetKey]);

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current
        ? {
            bold: current.isActive("bold"),
            italic: current.isActive("italic"),
            bullet: current.isActive("bulletList"),
            ordered: current.isActive("orderedList"),
            link: current.isActive("link"),
            canUndo: current.can().undo(),
            canRedo: current.can().redo(),
            empty: current.isEmpty,
          }
        : null,
  });

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  const applyLink = () => {
    if (!editor) return;
    const url = linkUrl.trim();
    if (!url) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      const href = /^(https?:|mailto:)/i.test(url) ? url : `https://${url}`;
      if (editor.state.selection.empty) {
        editor.chain().focus().insertContent(`<a href="${href.replace(/"/g, "&quot;")}">${url}</a> `).run();
      } else {
        editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
      }
    }
    setLinkOpen(false);
    setLinkUrl("");
  };

  const tools: { icon: LucideIcon; label: string; active?: boolean; disabled?: boolean; run: () => void }[] = [
    { icon: Bold, label: "Bold", active: state?.bold, run: () => editor?.chain().focus().toggleBold().run() },
    { icon: Italic, label: "Italic", active: state?.italic, run: () => editor?.chain().focus().toggleItalic().run() },
    { icon: List, label: "Bulleted list", active: state?.bullet, run: () => editor?.chain().focus().toggleBulletList().run() },
    { icon: ListOrdered, label: "Numbered list", active: state?.ordered, run: () => editor?.chain().focus().toggleOrderedList().run() },
    {
      icon: Link2,
      label: "Link",
      active: state?.link || linkOpen,
      run: () => {
        setLinkUrl((editor?.getAttributes("link").href as string | undefined) ?? "");
        setLinkOpen((open) => !open);
      },
    },
  ];

  return (
    <div className="overflow-hidden rounded-xl border bg-background focus-within:ring-2 focus-within:ring-ring/40">
      <div className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 px-1.5 py-1">
        {tools.map((tool) => (
          <Button
            key={tool.label}
            type="button"
            variant="ghost"
            size="icon"
            className={cn("size-8 text-muted-foreground", tool.active && "bg-background text-foreground shadow-sm")}
            aria-label={tool.label}
            title={tool.label}
            aria-pressed={tool.active}
            disabled={!editor || tool.disabled}
            onClick={tool.run}
          >
            <tool.icon />
          </Button>
        ))}
        {state?.link ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground"
            aria-label="Remove link"
            title="Remove link"
            onClick={() => editor?.chain().focus().extendMarkRange("link").unsetLink().run()}
          >
            <Unlink />
          </Button>
        ) : null}
        <span className="mx-1 h-5 w-px bg-border" aria-hidden />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground"
          aria-label="Undo"
          title="Undo"
          disabled={!state?.canUndo}
          onClick={() => editor?.chain().focus().undo().run()}
        >
          <Undo2 />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground"
          aria-label="Redo"
          title="Redo"
          disabled={!state?.canRedo}
          onClick={() => editor?.chain().focus().redo().run()}
        >
          <Redo2 />
        </Button>
      </div>

      {linkOpen ? (
        <div className="flex items-center gap-2 border-b px-2 py-2">
          <Input
            autoFocus
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyLink();
              }
              if (event.key === "Escape") setLinkOpen(false);
            }}
            placeholder="https://example.com"
            aria-label="Link address"
            className="h-8"
          />
          <Button type="button" size="sm" onClick={applyLink}>
            {linkUrl.trim() ? "Apply" : "Remove"}
          </Button>
        </div>
      ) : null}

      <div className="relative" style={{ minHeight }}>
        {state?.empty ? (
          <p className="pointer-events-none absolute left-3.5 top-3 text-[15px] text-muted-foreground">{placeholder}</p>
        ) : null}
        <EditorContent editor={editor} className="[&_.ProseMirror]:min-h-[inherit]" style={{ minHeight }} />
      </div>
    </div>
  );
}
