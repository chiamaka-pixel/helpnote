"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Crop as CropIcon, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/fields";
import { Alert } from "@/components/ui/feedback";
import { emptyCrop, renderImage, renderPdfPage, type Adjustments, type Crop, type ScanDocument } from "./scanner-engine";

type PreviewProps = {
  source: ScanDocument;
  page: number;
  setPage: (page: number) => void;
  selection: number[];
  setSelection: (pages: number[]) => void;
  adjustments: Adjustments;
  adjust: (adjustments: Adjustments) => void;
  locked: boolean;
};

export function DocumentPreview({ source, page, setPage, selection, setSelection, adjustments, adjust, locked }: PreviewProps) {
  const surface = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(100);
  const [cropping, setCropping] = useState(false);
  const [failed, setFailed] = useState<{ source: ScanDocument; page: number; adjustments: Adjustments } | null>(null);
  const pages = source.kind === "pdf" ? source.pdf.numPages : 1;

  useEffect(() => {
    const wrapper = surface.current;
    if (!wrapper) return;
    const abort = new AbortController();
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    async function draw() {
      if (source.kind === "image") renderImage(source.bitmap, canvas, adjustments, true);
      else {
        const previewPage = await source.pdf.getPage(page);
        await renderPdfPage(previewPage, canvas, adjustments, abort.signal, true);
      }
      if (!abort.signal.aborted) wrapper?.replaceChildren(canvas);
    }
    const drawing = draw().catch(() => { if (!abort.signal.aborted) setFailed({ source, page, adjustments }); });
    return () => {
      abort.abort();
      canvas.remove();
      void drawing.then(() => {
        canvas.width = 0;
        canvas.height = 0;
      });
    };
  }, [source, page, adjustments]);

  function cropEdge(edge: keyof Crop, value: number) {
    adjust({ ...adjustments, crop: { ...adjustments.crop, [edge]: value } });
  }

  return (
    <>
      <div className="scan-tools" role="group" aria-label="Preview controls">
        <IconButton aria-label="Zoom out" title="Zoom out" disabled={zoom <= 50} onClick={() => setZoom(zoom - 25)}><ZoomOut aria-hidden="true" /></IconButton>
        <span className="scan-meter" aria-live="polite">{zoom}%</span>
        <IconButton aria-label="Zoom in" title="Zoom in" disabled={zoom >= 250} onClick={() => setZoom(zoom + 25)}><ZoomIn aria-hidden="true" /></IconButton>
        <IconButton aria-label="Rotate clockwise" title="Rotate clockwise" disabled={locked} onClick={() => adjust({ ...adjustments, rotation: (adjustments.rotation + 90) % 360 })}><RotateCw aria-hidden="true" /></IconButton>
        {source.kind === "image" && <IconButton aria-label="Crop image" title="Crop image" aria-pressed={cropping} aria-expanded={cropping} aria-controls="scan-crop"
          disabled={locked} onClick={() => setCropping(!cropping)}><CropIcon aria-hidden="true" /></IconButton>}
      </div>
      <div className="scan-preview-viewport" tabIndex={0} role="region" aria-label="Scrollable document image">
        <div ref={surface} className="scan-preview-canvas" role="img" aria-label={source.kind === "pdf" ? `Page ${page} of ${pages}` : "Selected image"} style={{ zoom: zoom / 100 }} />
      </div>
      {failed?.source === source && failed.page === page && failed.adjustments === adjustments && <Alert tone="error" title="Could not display the preview." />}
      {source.kind === "pdf" && (
        <div className="scan-page-controls">
          <div className="scan-tools" role="group" aria-label="PDF pages">
            <IconButton aria-label="Previous page" title="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft aria-hidden="true" /></IconButton>
            <span className="scan-meter" aria-live="polite">Page {page} of {pages}</span>
            <IconButton aria-label="Next page" title="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)}><ChevronRight aria-hidden="true" /></IconButton>
          </div>
          <details className="scan-options">
            <summary>Pages to extract · {selection.length} selected</summary>
            <fieldset disabled={locked}>
              <legend className="sr-only">Select PDF pages</legend>
              <div className="scan-file-actions">
                <Button variant="outline" onClick={() => setSelection(Array.from({ length: pages }, (_, index) => index + 1))}>Select all</Button>
                <Button variant="ghost" onClick={() => setSelection([])}>Clear selection</Button>
              </div>
              <div className="scan-page-selection">
                {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
                  <label key={number}><Checkbox checked={selection.includes(number)} onChange={(event) =>
                    setSelection(event.target.checked ? [...selection, number].sort((a, b) => a - b) : selection.filter((value) => value !== number))
                  } />Page {number}</label>
                ))}
              </div>
            </fieldset>
          </details>
        </div>
      )}
      {source.kind === "image" && <fieldset className="scan-crop" id="scan-crop" hidden={!cropping} disabled={locked}>
        <legend>Crop image</legend>
        <p>Trim the original image edges. The preview shows the cropped result.</p>
        <div className="scan-crop-controls">
          {(["top", "right", "bottom", "left"] as const).map((edge) => (
            <label key={edge}><span>{edge} <span aria-hidden="true">{adjustments.crop[edge]}%</span></span>
              <input type="range" min={0} max={45} step={1} value={adjustments.crop[edge]} aria-valuetext={`${adjustments.crop[edge]} percent`}
                onChange={(event) => cropEdge(edge, event.target.valueAsNumber)} />
            </label>
          ))}
        </div>
        <Button variant="ghost" onClick={() => adjust({ ...adjustments, crop: emptyCrop })}>Reset crop</Button>
      </fieldset>}
      <details className="scan-options">
        <summary>Image cleanup</summary>
        <fieldset disabled={locked}>
          <legend className="sr-only">OCR image cleanup</legend>
          <label><Checkbox checked={adjustments.grayscale} onChange={(event) => adjust({ ...adjustments, grayscale: event.target.checked })} /> Grayscale</label>
          <label><Checkbox checked={adjustments.contrast} onChange={(event) => adjust({ ...adjustments, contrast: event.target.checked })} /> Increase contrast</label>
          {source.kind === "image" && <label className="scan-straighten">
            <span>Straighten image <span aria-hidden="true">{adjustments.straightening}°</span></span>
            <input type="range" min={-20} max={20} step={1} value={adjustments.straightening} aria-valuetext={`${adjustments.straightening} degrees`}
              onChange={(event) => adjust({ ...adjustments, straightening: event.target.valueAsNumber })} />
          </label>}
          {source.kind === "pdf" && <p>Cleanup applies to all OCR pages. Rotation applies to the page shown.</p>}
        </fieldset>
      </details>
    </>
  );
}
