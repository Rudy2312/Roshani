"use client";

import React, { useEffect, useMemo, useState } from "react";

export interface PreviewFileItem {
  name: string;
  dataUrl: string;
  label?: string;
}

interface FilePreviewModalProps {
  file: PreviewFileItem | null;
  files?: PreviewFileItem[];
  onClose: () => void;
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const commaIdx = dataUrl.indexOf(",");
    if (commaIdx === -1) return null;
    const header = dataUrl.slice(0, commaIdx);
    const body = dataUrl.slice(commaIdx + 1);
    const mimeMatch = /^data:([^;]+)/i.exec(header);
    const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
    if (/(html|svg|xml|javascript|ecmascript|vbscript)/i.test(mime)) return null;

    if (/;base64$/i.test(header)) {
      const binary = atob(body);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new Blob([bytes], { type: mime });
    }
    return new Blob([decodeURIComponent(body)], { type: mime });
  } catch {
    return null;
  }
}

export function FilePreviewModal({ file, files, onClose }: FilePreviewModalProps) {
  const items = useMemo(() => {
    if (files && files.length > 0) return files;
    return file ? [file] : [];
  }, [file, files]);

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [items]);

  const current = items[activeIndex] ?? items[0] ?? null;

  const blobUrl = useMemo(() => {
    if (!current || !current.dataUrl.startsWith("data:")) return null;
    if (current.dataUrl.startsWith("data:image/")) return null;
    if (current.dataUrl.startsWith("data:text/plain")) return null;
    const blob = dataUrlToBlob(current.dataUrl);
    return blob ? URL.createObjectURL(blob) : null;
  }, [current]);

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  if (!current) return null;

  const isImage = /^data:image\/(png|jpeg|jpg|webp|gif);/i.test(current.dataUrl);
  const isText = /^data:text\/plain(?:;|,)/i.test(current.dataUrl);
  const isPdf = /^data:application\/pdf(?:;|,)/i.test(current.dataUrl);

  let decodedText = "";
  if (isText) {
    const commaIdx = current.dataUrl.indexOf(",");
    if (commaIdx !== -1) {
      const raw = current.dataUrl.slice(commaIdx + 1);
      try {
        decodedText = /;base64$/i.test(current.dataUrl.slice(0, commaIdx))
          ? atob(raw)
          : decodeURIComponent(raw);
      } catch {
        decodedText = raw;
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[80vh] w-full max-w-3xl flex-col rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#C9C4BA]/50 pb-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-[#003B3B]">{current.name}</h3>
            {current.label && (
              <p className="truncate text-[11px] text-[#244C3A]/75">{current.label}</p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <a
              href={blobUrl || current.dataUrl}
              download={current.name}
              className="rounded-full bg-[#244C3A] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              Download
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#C9C4BA] px-3.5 py-1.5 text-xs font-semibold text-[#244C3A] hover:bg-[#F6F0E4]"
            >
              Close
            </button>
          </div>
        </div>

        {items.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {items.map((item, idx) => (
              <button
                key={`${item.name}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  idx === activeIndex
                    ? "bg-[#244C3A] text-[#FFFFFF]"
                    : "border border-[#C9C4BA] bg-[#F6F0E4]/60 text-[#003B3B] hover:bg-[#F6F0E4]"
                }`}
              >
                {item.label || item.name}
              </button>
            ))}
          </div>
        )}

        <div className="mt-3 flex min-h-0 flex-1 items-center justify-center overflow-auto rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/40 p-2">
          {isImage ? (
            <img
              src={current.dataUrl}
              alt={current.name}
              className="mx-auto max-h-[65vh] max-w-full rounded-lg object-contain"
            />
          ) : isText ? (
            <pre className="h-full w-full overflow-auto whitespace-pre-wrap rounded-lg bg-[#FFFFFF] p-4 font-sans text-xs leading-relaxed text-[#003B3B]">
              {decodedText}
            </pre>
          ) : isPdf ? (
            <iframe
              src={blobUrl || current.dataUrl}
              title={current.name}
              className="h-full w-full rounded-lg bg-[#FFFFFF]"
            />
          ) : (
            <div className="max-w-md space-y-3 p-6 text-center">
              <p className="text-sm font-bold text-[#003B3B]">{current.name}</p>
              <p className="text-xs text-[#244C3A]/80">
                Inline preview is not supported for this file format in the browser. Use Download to open it locally.
              </p>
              <a
                href={blobUrl || current.dataUrl}
                download={current.name}
                className="inline-block rounded-full bg-[#244C3A] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Download File
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
