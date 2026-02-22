"use client";

import { useCompletion } from "@ai-sdk/react";
import { useMemo, useRef, useState } from "react";
import { INITIAL_TEXT, TRANSFORM_ACTIONS, type TransformId } from "./utils";

type RewriteSession = {
  start: number;
  end: number;
  originalText: string;
  baseContent: string;
};

const TOOLBAR_OFFSET_Y = 14;
const TOOLBAR_VIEWPORT_PADDING = 12;
const TOOLBAR_ESTIMATED_HEIGHT = 320;

export default function RewriterPage() {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const rewriteSessionRef = useRef<RewriteSession | null>(null);
  const [content, setContent] = useState(INITIAL_TEXT);
  const [showMenu, setShowMenu] = useState(false);
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rewriteSession, setRewriteSession] = useState<RewriteSession | null>(
    null,
  );
  const [selectedRange, setSelectedRange] = useState<{
    start: number;
    end: number;
    text: string;
  } | null>(null);
  const [toolbarPosition, setToolbarPosition] = useState({
    x: 0,
    y: 0,
    visible: false,
  });

  const { completion, complete, isLoading, stop } = useCompletion({
    api: "/api/rewriter",
    streamProtocol: "text",
    onFinish: (_prompt, streamedCompletion) => {
      const session = rewriteSessionRef.current;
      if (!session) return;

      const finalText = streamedCompletion.trim()
        ? streamedCompletion
        : session.originalText;
      finalizeRewrite(session, finalText);
      rewriteSessionRef.current = null;
      setActiveAction(null);
      setRewriteSession(null);
    },
    onError: (error) => {
      setErrorMessage(error.message || "Rewrite failed. Please try again.");
      rewriteSessionRef.current = null;
      setActiveAction(null);
      setRewriteSession(null);
    },
  });

  const selectedCount = useMemo(() => {
    if (!selectedRange?.text) return 0;
    return selectedRange.text.trim().split(/\s+/).filter(Boolean).length;
  }, [selectedRange]);

  const updateSelection = (event?: React.MouseEvent<HTMLTextAreaElement>) => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;

    if (start === end) {
      setSelectedRange(null);
      setToolbarPosition((prev) => ({ ...prev, visible: false }));
      setShowMenu(false);
      return;
    }

    const text = el.value.slice(start, end);
    setSelectedRange({ start, end, text });

    const rect = el.getBoundingClientRect();
    const x = event ? event.clientX : rect.left + rect.width / 2;
    const rawY = event
      ? event.clientY + TOOLBAR_OFFSET_Y
      : rect.top + TOOLBAR_OFFSET_Y;
    const minY = TOOLBAR_VIEWPORT_PADDING;
    const maxY =
      typeof window !== "undefined"
        ? window.innerHeight -
          TOOLBAR_ESTIMATED_HEIGHT -
          TOOLBAR_VIEWPORT_PADDING
        : rawY;
    const y = Math.min(Math.max(rawY, minY), Math.max(minY, maxY));
    setToolbarPosition({ x, y, visible: true });
  };

  const finalizeRewrite = (session: RewriteSession, rewrittenText: string) => {
    const before = session.baseContent.slice(0, session.start);
    const after = session.baseContent.slice(session.end);
    const next = `${before}${rewrittenText}${after}`;
    const nextCursorEnd = session.start + rewrittenText.length;

    setContent(next);
    setShowMenu(false);
    setToolbarPosition((prev) => ({ ...prev, visible: false }));

    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(session.start, nextCursorEnd);
      setSelectedRange({
        start: session.start,
        end: nextCursorEnd,
        text: rewrittenText,
      });
    });
  };

  const displayContent = useMemo(() => {
    if (!rewriteSession) return content;
    const before = rewriteSession.baseContent.slice(0, rewriteSession.start);
    const after = rewriteSession.baseContent.slice(rewriteSession.end);
    const streamedText =
      completion.length > 0 ? completion : rewriteSession.originalText;
    return `${before}${streamedText}${after}`;
  }, [completion, content, rewriteSession]);

  const runAction = async (
    actionId: TransformId | "custom",
    customInstruction?: string,
  ) => {
    if (!selectedRange?.text) return;
    if (isLoading) return;

    const session: RewriteSession = {
      start: selectedRange.start,
      end: selectedRange.end,
      originalText: selectedRange.text,
      baseContent: content,
    };

    setErrorMessage(null);
    setActiveAction(actionId);
    setRewriteSession(session);
    rewriteSessionRef.current = session;

    try {
      await complete(selectedRange.text, {
        body: {
          actionId: actionId === "custom" ? undefined : actionId,
          selectedText: selectedRange.text,
          customInstruction,
          contextBefore: content.slice(
            Math.max(0, selectedRange.start - 240),
            selectedRange.start,
          ),
          contextAfter: content.slice(
            selectedRange.end,
            selectedRange.end + 240,
          ),
        },
      });
    } catch (error) {
      // useCompletion onError handles UI error state
      console.error(error);
    }
  };

  const handleStop = () => {
    stop();
    const session = rewriteSessionRef.current;
    if (!session) return;

    const finalText = completion.trim() ? completion : session.originalText;
    finalizeRewrite(session, finalText);
    rewriteSessionRef.current = null;
    setActiveAction(null);
    setRewriteSession(null);
  };

  const runCustomTransform = async () => {
    if (!selectedRange?.text) return;
    const instruction = window.prompt("Describe your custom transform");
    if (!instruction) return;
    await runAction("custom", instruction);
  };

  return (
    <main className="min-h-screen bg-zinc-50 text-zinc-900 p-6 md:p-10">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-semibold">
          AI Content Rewriter (Frontend Demo)
        </h1>
        <p className="text-sm text-zinc-600 mt-2">
          Highlight text in the editor to open AI transform actions.
        </p>
        {errorMessage && (
          <p className="text-sm text-red-600 mt-2">{errorMessage}</p>
        )}

        <div className="mt-8 relative">
          {toolbarPosition.visible && (
            <div
              className="fixed z-20 -translate-x-1/2"
              style={{ left: toolbarPosition.x, top: toolbarPosition.y }}
              onMouseDown={(e) => e.preventDefault()}
            >
              <div className="flex items-center gap-2 rounded-xl bg-white border border-zinc-200 shadow-lg px-2 py-1.5">
                <button
                  type="button"
                  className="text-sm font-semibold rounded-md px-3 py-1 hover:bg-zinc-100"
                  onClick={() => setShowMenu((prev) => !prev)}
                  disabled={isLoading}
                >
                  AI
                </button>
                <span className="text-xs text-zinc-500">
                  {selectedCount} words
                </span>
                {isLoading && (
                  <button
                    type="button"
                    className="text-xs rounded-md px-2 py-1 text-zinc-600 hover:bg-zinc-100"
                    onClick={handleStop}
                  >
                    Stop
                  </button>
                )}
              </div>

              {showMenu && (
                <div className="mt-2 w-60 rounded-xl border border-zinc-200 bg-white shadow-xl p-2">
                  <button
                    type="button"
                    className="w-full text-left px-3 py-2 text-sm rounded-md hover:bg-zinc-100"
                    onClick={runCustomTransform}
                    disabled={isLoading}
                  >
                    Custom transform
                  </button>
                  <button
                    type="button"
                    className="w-full text-left px-3 py-2 text-sm rounded-md text-zinc-400 cursor-not-allowed"
                    disabled
                  >
                    Saved transforms
                  </button>
                  <div className="my-2 border-t border-zinc-100" />

                  {TRANSFORM_ACTIONS.map((action) => (
                    <button
                      key={action.id}
                      type="button"
                      className="w-full text-left px-3 py-2 text-sm rounded-md hover:bg-zinc-100 disabled:text-zinc-400"
                      onClick={() => runAction(action.id)}
                      disabled={isLoading}
                    >
                      {isLoading && activeAction === action.id
                        ? "Rewriting..."
                        : action.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={displayContent}
            onChange={(e) => setContent(e.target.value)}
            onMouseUp={updateSelection}
            onKeyUp={() => updateSelection()}
            readOnly={isLoading}
            placeholder="Write your content here..."
            className="w-full min-h-[420px] rounded-2xl border border-zinc-300 bg-white p-6 text-[15px] leading-7 shadow-sm focus:outline-none focus:ring-2 focus:ring-zinc-300"
          />
        </div>
      </div>
    </main>
  );
}
