import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const templateRoot = new URL("../", import.meta.url);

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server renders VoxClip product HTML", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /VoxClip/i);
  assert.match(html, /<title>[^<]*VoxClip[^<]*<\/title>/i);
  assert.match(html, /name=["']description["'][^>]*content=["'][^"']{3,}["']/i);
});

test("page entry wires VoxClip studio-v3 shell and studio-v3 component is present", async () => {
  const [page, studioV3, layout] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/studio-v3.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(
    page,
    /export\s*{\s*default\s*}\s*from\s+["']\.\/studio-v3["']\s*;/,
  );
  assert.match(studioV3, /export\s+default\s+function\s+StudioV3\b/);
  assert.match(layout, /title:\s*["']VoxClip\s*[—-]\s*Sesinden Klip Yarat["']/i);
  assert.match(layout, /description:\s*["'][^"']{10,}["']/);
  assert.match(studioV3, /VoxClip|VOXCLIP/i);
  assert.match(studioV3, /SÖZLERİ|söz|lyrics/i);
});

test("template preview files stay isolated", async () => {
  const previewRoot = new URL("../app/_sites-preview/", import.meta.url);
  const [preview, css, files] = await Promise.all([
    readFile(new URL("SkeletonPreview.tsx", previewRoot), "utf8"),
    readFile(new URL("preview.css", previewRoot), "utf8"),
    readdir(previewRoot),
  ]);

  assert.deepEqual(
    files
      .map((value) => value.toLowerCase())
      .sort(),
    ["preview.css", "skeletonpreview.tsx"],
  );
  assert.match(preview, /SkeletonPreview/);
  assert.match(preview, /sites-skeleton-shell/);
  assert.match(preview, /sites-skeleton-status/);
  assert.match(css, /position:\s*fixed/);
  assert.match(css, /inset:\s*0/);
  assert.match(css, /opacity:\s*0\.52/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});