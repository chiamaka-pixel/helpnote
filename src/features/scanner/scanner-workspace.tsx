"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { Camera, Copy, Download, ScanText, ShieldCheck, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormLabel, Textarea, TextInput } from "@/components/ui/fields";
import { Alert } from "@/components/ui/feedback";
import { Dialog, DialogClose } from "@/components/ui/overlays";
import { LuminousField } from "@/components/workspace/luminous-field";
import { PageIntro } from "@/components/workspace/shared";
import type { ProjectOption } from "@/features/projects/project-model";
import { acceptedDocuments, scannerLimits } from "./document";
import { DocumentPreview } from "./document-preview";
import { SaveScan } from "./save-scan";
import { closeDocument, extractDocument, noAdjustments, openDocument, PdfPasswordRequired, type ScanDocument, type ScanProgress } from "./scanner-engine";

export function ScannerWorkspace({ projects }: { projects: ProjectOption[] }) {
  const chooser = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const opened = useRef<ScanDocument | null>(null);
  const opening = useRef<AbortController | null>(null);
  const extraction = useRef<AbortController | null>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const extractButton = useRef<HTMLButtonElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const focusAfterScan = useRef<"extract" | "review" | null>(null);
  const [source, setSource] = useState<ScanDocument | null>(null);
  const [sourceVersion, setSourceVersion] = useState(0);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [protectedFile, setProtectedFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState([1]);
  const [adjustments, adjust] = useState(noAdjustments);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [progress, setProgress] = useState<ScanProgress>();
  const [retry, setRetry] = useState(false);
  const [result, setResult] = useState<{ name: string; confidence?: number; emptyPages: number[] }>();
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState("");
  const [scanError, setScanError] = useState("");
  const processing = Boolean(progress);
  const locked = processing || loading;
  const extractLabel = retry ? "Retry extraction" : "Extract text";
  const rotation = source?.kind === "pdf" ? (rotations[page] ?? 0) : adjustments.rotation;
  const previewAdjustments = useMemo(() => ({ ...adjustments, rotation }), [adjustments, rotation]);

  useEffect(() => () => {
    opening.current?.abort();
    extraction.current?.abort();
    closeDocument(opened.current);
    opened.current = null;
  }, []);

  useEffect(() => {
    if (processing) cancelButton.current?.focus({ preventScroll: true });
    else if (focusAfterScan.current) {
      const destination = focusAfterScan.current === "review" ? reviewHeading : extractButton;
      destination.current?.focus({ preventScroll: true });
      focusAfterScan.current = null;
    }
  }, [processing]);

  function adjustPreview(next: typeof adjustments) {
    if (source?.kind === "pdf") {
      if (next.rotation !== rotation) setRotations((current) => ({ ...current, [page]: next.rotation }));
      if (next.grayscale !== adjustments.grayscale || next.contrast !== adjustments.contrast) {
        adjust({ ...adjustments, grayscale: next.grayscale, contrast: next.contrast });
      }
    } else {
      adjust(next);
    }
  }

  async function choose(file?: File, unlock?: string) {
    if (!file || extraction.current) return;
    opening.current?.abort();
    const abort = new AbortController();
    opening.current = abort;
    setLoading(true);
    setError("");
    setProtectedFile(null);
    setPassword("");
    try {
      const document = await openDocument(file, abort.signal, unlock);
      if (abort.signal.aborted) {
        closeDocument(document);
        return;
      }
      closeDocument(opened.current);
      opened.current = document;
      setSource(document);
      setSourceVersion((current) => current + 1);
      setPage(1);
      setPages(Array.from({ length: document.kind === "pdf" ? document.pdf.numPages : 1 }, (_, index) => index + 1));
      adjust(noAdjustments);
      setRotations({});
      setScanError("");
      setRetry(false);
      setFeedback("");
    } catch (problem) {
      if (abort.signal.aborted) return;
      if (problem instanceof PdfPasswordRequired) setProtectedFile(file);
      setError(problem instanceof Error ? problem.message : "Could not open this document.");
    } finally {
      if (!abort.signal.aborted) {
        opening.current = null;
        setLoading(false);
      }
    }
  }

  function receive(files: FileList | File[]) {
    if (files.length > 1) {
      setError("Choose one document at a time.");
      return;
    }
    void choose(files[0]);
  }

  const handlePaste = useEffectEvent((event: ClipboardEvent) => {
    const files = [...(event.clipboardData?.files ?? [])].filter((file) => file.type.startsWith("image/"));
    if (!files.length || extraction.current) return;
    event.preventDefault();
    receive(files);
  });

  useEffect(() => {
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, []);

  function removeDocument() {
    opening.current?.abort();
    opening.current = null;
    closeDocument(opened.current);
    opened.current = null;
    setSource(null);
    setLoading(false);
    setProtectedFile(null);
    setPassword("");
    setError("");
    setScanError("");
    setRetry(false);
  }

  async function extract() {
    if (!source || !pages.length || extraction.current || opening.current) return;
    const abort = new AbortController();
    extraction.current = abort;
    focusAfterScan.current = "extract";
    setProgress({ page: pages[0], position: 1, total: pages.length, message: "Preparing document…" });
    setScanError("");
    setFeedback("");
    setRetry(false);
    try {
      const extracted = await extractDocument(source, pages, adjustments, rotations, abort.signal, setProgress);
      abort.signal.throwIfAborted();
      if (extracted.text) {
        focusAfterScan.current = "review";
        setText(extracted.text);
        setResult({ name: source.file.name, confidence: extracted.confidence, emptyPages: extracted.emptyPages });
        setFeedback("Extraction complete. Review the text before saving.");
      } else {
        setScanError("No readable text was found. Try a clearer image, rotate the page or adjust image cleanup.");
        setRetry(true);
      }
    } catch {
      if (!abort.signal.aborted) {
        setScanError("Could not finish extracting text. Check that the document can be previewed and try again.");
        setRetry(true);
      }
    } finally {
      if (extraction.current === abort) {
        extraction.current = null;
        setProgress(undefined);
      }
    }
  }

  function cancelExtraction() {
    extraction.current?.abort();
    extraction.current = null;
    setProgress(undefined);
    setRetry(true);
    setFeedback("Extraction cancelled.");
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback("Text copied.");
    } catch {
      setFeedback("Could not access the clipboard. Select the text to copy it, or download a TXT file.");
    }
  }

  function downloadText() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    link.download = (result?.name || source?.file.name || "scanned-document").replace(/\.[^.]+$/, "") + ".txt";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <div className="ws-page scan-workspace">
      <PageIntro title="Document Scanner" description="Extract editable text from images and PDFs." />
      <p className="scan-privacy"><ShieldCheck size={17} aria-hidden="true" /> Files stay in this browser. HelpNote saves only the text you choose to add to a note.</p>
      <input hidden ref={chooser} type="file" accept={acceptedDocuments} aria-label="Choose a document" onChange={(event) => {
        if (event.target.files) receive(event.target.files);
        event.target.value = "";
      }} />
      <input hidden ref={camera} type="file" accept="image/*" capture="environment" aria-label="Capture a document photograph" onChange={(event) => {
        if (event.target.files) receive(event.target.files);
        event.target.value = "";
      }} />
      <div className="scan-layout">
        <section className="scan-panel" aria-labelledby="scan-preview-title"
          onDragEnter={(event) => { if (event.dataTransfer.types.includes("Files")) { event.preventDefault(); setDragging(true); } }}
          onDragOver={(event) => { if (event.dataTransfer.types.includes("Files")) event.preventDefault(); }}
          onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
          onDrop={(event) => { event.preventDefault(); setDragging(false); if (!locked) receive(event.dataTransfer.files); }}>
          {source ? <>
            <div className="scan-panel-heading"><div><h2 id="scan-preview-title">Document preview</h2><p className="scan-name">{source.file.name}</p></div>
              <div className="scan-file-actions">
                <Button variant="outline" onClick={() => chooser.current?.click()} disabled={locked}>Replace</Button>
                <Button variant="ghost" onClick={removeDocument} disabled={locked}><Trash2 aria-hidden="true" /> Remove</Button>
              </div>
            </div>
            <DocumentPreview key={sourceVersion}
              source={source} page={page} setPage={setPage} selection={pages} setSelection={setPages} adjustments={previewAdjustments} adjust={adjustPreview} locked={locked} />
          </> : <div className="scan-upload" data-dragging={dragging || undefined}>
            <LuminousField />
            <div className="scan-upload-content">
              <span className="scan-upload-icon"><ScanText size={30} aria-hidden="true" /></span>
              <h2 id="scan-preview-title">Choose a document</h2>
              <p>Drop a file here or paste an image from your clipboard.</p>
              <div className="scan-file-actions">
                <Button onClick={() => chooser.current?.click()} disabled={loading}><Upload aria-hidden="true" /> Browse files</Button>
                <Button variant="outline" onClick={() => camera.current?.click()} disabled={loading}><Camera aria-hidden="true" /> Use camera</Button>
              </div>
              <small>JPEG, PNG, WebP, PDF · up to {scannerLimits.fileBytes / 1_000_000} MB and {scannerLimits.pdfPages} PDF pages</small>
            </div>
          </div>}
          {source && dragging && <p role="status">Drop a file to replace this document.</p>}
          {loading && <p role="status">Opening document…</p>}
          {error && <Alert title={error} tone="error" />}
          {protectedFile && <form className="scan-password" onSubmit={(event) => { event.preventDefault(); void choose(protectedFile, password); }}>
            <FormLabel htmlFor="scanner-pdf-password">PDF password</FormLabel>
            <TextInput id="scanner-pdf-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="off" />
            <div className="scan-file-actions"><Button type="submit">Unlock PDF</Button><Button variant="ghost" onClick={() => { setProtectedFile(null); setPassword(""); setError(""); }}>Cancel</Button></div>
          </form>}
          {progress ? <div className="scan-progress" aria-label="Extraction progress">
            <div className="scan-sweep" aria-hidden="true" />
            <p role="status">{source?.kind === "pdf" ? `Page ${progress.page} · ${progress.position} of ${progress.total} selected. ` : ""}{progress.message}</p>
            <progress aria-label="Current page recognition" max={1} value={progress.fraction} />
            <Button ref={cancelButton} variant="outline" onClick={cancelExtraction}>Cancel extraction</Button>
          </div> : source && <div className="scan-extract">
            {text.trim() ?
              <Dialog trigger={<Button ref={extractButton} disabled={loading || !pages.length}><ScanText aria-hidden="true" />{extractLabel}</Button>}
                title="Replace the current text?"
                description="Your edited text will be replaced when extraction succeeds. You can copy or download it before continuing."
                footer={<><DialogClose asChild><Button variant="ghost">Keep current text</Button></DialogClose>
                  <DialogClose asChild><Button onClick={() => void extract()}>Extract and replace</Button></DialogClose></>} />
              : <Button ref={extractButton} disabled={loading || !pages.length} onClick={() => void extract()}><ScanText aria-hidden="true" />{extractLabel}</Button>}
            {!pages.length && <p>Select at least one PDF page to extract.</p>}
          </div>}
          {scanError && <Alert title={scanError} tone="error" />}
        </section>
        <section className="scan-panel scan-output" aria-labelledby="scan-output-title">
          <div className="scan-panel-heading"><h2 id="scan-output-title" ref={reviewHeading} tabIndex={-1}>Extracted text</h2></div>
          {result ? <p className="scan-name">From {result.name}</p> : null}
          <div className="scan-reading">
            <FormLabel htmlFor="scan-extracted" className="sr-only">Review extracted text</FormLabel>
            <Textarea id="scan-extracted" rows={11} value={text} disabled={Boolean(progress)} spellCheck
              placeholder="Extract text from a document or enter it here." onChange={(event) => { setText(event.target.value); setFeedback(""); }} />
            <p>English OCR works best with clear printed text. Review the results for mistakes. Handwriting recognition is unreliable.</p>
            {result?.confidence !== undefined && <p>Estimated OCR confidence of {result.confidence}%. Review the text even when confidence is high.</p>}
            {Boolean(result?.emptyPages.length) && <p>No readable text on {result?.emptyPages.length === 1 ? "page" : "pages"} {result?.emptyPages.join(", ")}.</p>}
            <div className="scan-file-actions">
              <Button variant="outline" disabled={!text.trim() || Boolean(progress)} onClick={copyText}><Copy aria-hidden="true" /> Copy text</Button>
              <Button variant="outline" disabled={!text.trim() || Boolean(progress)} onClick={downloadText}><Download aria-hidden="true" /> Download TXT</Button>
            </div>
            {feedback && <p role="status">{feedback}</p>}
          </div>
          <SaveScan text={text} sourceName={result?.name || source?.file.name || ""} locked={Boolean(progress)} projects={projects} />
        </section>
      </div>
    </div>
  );
}
