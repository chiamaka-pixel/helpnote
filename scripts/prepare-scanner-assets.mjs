import { cp, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const output = new URL("../public/scanner-assets/", import.meta.url);
const packageRoot = (name, resolver = require) => join(resolver.resolve(`${name}/package.json`), "..");
const tesseract = packageRoot("tesseract.js");
const core = packageRoot("tesseract.js-core", createRequire(join(tesseract, "package.json")));
const language = packageRoot("@tesseract.js-data/eng");
const pdf = packageRoot("pdfjs-dist");

const files = {
  "tesseract.min.js": join(tesseract, "dist/tesseract.min.js"),
  "tesseract.min.js.LICENSE.txt": join(tesseract, "dist/tesseract.min.js.LICENSE.txt"),
  "worker.min.js": join(tesseract, "dist/worker.min.js"),
  "worker.min.js.LICENSE.txt": join(tesseract, "dist/worker.min.js.LICENSE.txt"),
  "tesseract-core.LICENSE": join(core, "LICENSE"),
  "eng.traineddata.gz": join(language, "4.0.0_best_int/eng.traineddata.gz"),
  "pdf.worker.min.mjs": join(pdf, "legacy/build/pdf.worker.min.mjs"),
  "pdf.LICENSE": join(pdf, "LICENSE"),
  ...Object.fromEntries(["cmaps", "standard_fonts", "wasm", "iccs"].map((folder) => [folder, join(pdf, folder)])),
};
for (const variant of ["lstm", "simd-lstm", "relaxedsimd-lstm"]) {
  const script = `tesseract-core-${variant}.wasm.js`;
  files[script] = join(core, script);
}

await mkdir(output, { recursive: true });
await Promise.all(Object.entries(files).map(([name, source]) =>
  cp(source, new URL(name, output), { recursive: true }),
));
