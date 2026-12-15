/* global self */
self.importScripts("/scanner-assets/tesseract.min.js");

const assets = new URL("/scanner-assets/", self.location.href).href;
let engine;

self.onmessage = async ({ data: { image } }) => {
  try {
    engine ??= await self.Tesseract.createWorker("eng", self.Tesseract.OEM.LSTM_ONLY, {
      workerPath: assets + "worker.min.js",
      langPath: assets,
      corePath: assets,
      workerBlobURL: false,
      logger({ status, progress }) {
        self.postMessage({ type: "progress", status, progress });
      },
      errorHandler() {
        self.postMessage({ type: "failed" });
      },
    });
    let { data: { text, confidence } } = await engine.recognize(image);
    if (!text.trim()) {
      self.postMessage({ type: "progress", status: "checking sparse text" });
      ({ data: { text, confidence } } = await engine.recognize(image, { tessedit_pageseg_mode: self.Tesseract.PSM.SPARSE_TEXT }));
    }
    self.postMessage({ type: "result", text, confidence });
  } catch {
    self.postMessage({ type: "failed" });
  }
};
