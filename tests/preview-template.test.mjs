import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

test("preview template keeps loading skeleton isolated and stable", async () => {
  const previewRoot = new URL("../app/_sites-preview/", import.meta.url);
  const [preview, css, files, packageJson] = await Promise.all([
    readFile(new URL("SkeletonPreview.tsx", previewRoot), "utf8"),
    readFile(new URL("preview.css", previewRoot), "utf8"),
    readdir(previewRoot),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.deepEqual(
    files
      .map((value) => value.toLowerCase())
      .sort(),
    ["preview.css", "skeletonpreview.tsx"],
  );
  assert.match(preview, /from "react-loading-skeleton"/);
  assert.match(preview, /react-loading-skeleton\/dist\/skeleton\.css/);
  assert.match(preview, /sites-skeleton-search-placeholder/);
  assert.match(css, /\.sites-skeleton-shell/);
  assert.match(css, /position:\s*fixed/);
  assert.match(css, /inset:\s*0/);
  assert.match(css, /opacity:\s*0\.52/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(packageJson, /"react-loading-skeleton"\s*:\s*"/);
});