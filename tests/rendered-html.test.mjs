import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render(pathname = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${pathname}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the profit structure simulator", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="ja">/i);
  assert.match(html, /<title>収益構造シミュレーター｜経営戦略論<\/title>/i);
  assert.match(html, /WTP（支払意思額）/);
  assert.match(html, /損益分岐点/);
  assert.match(html, /経験曲線/);
  assert.match(html, /2倍ごとのコスト低下率/);
  assert.match(html, /対応する習熟率（コスト残存率）：(?:<!-- -->)?80(?:<!-- -->)?%/);
  assert.match(html, /このシミュレーターの前提と限界/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|react-loading-skeleton/i);
});

test("server-renders the strategy analysis canvas", async () => {
  const response = await render("/strategy-analysis-canvas");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<title>戦略分析キャンバス｜経営戦略論<\/title>/i);
  assert.match(html, /分析の主語と境界を固定する/);
  assert.match(html, /分析コーチ/);
  assert.match(html, /この端末に自動保存|下書きを確認中/);
});

test("canvas keeps evidence, VRIO, and local drafts explicit", async () => {
  const page = await readFile(new URL("../app/strategy-analysis-canvas/page.tsx", import.meta.url), "utf8");
  assert.match(page, /window\.localStorage\.setItem/);
  assert.match(page, /classifyVrio/);
  assert.match(page, /ファイブフォースでは企業全体ではなく/);
  assert.match(page, /主張と根拠資料を結びつける/);
  assert.doesNotMatch(page, /fiveForcesScore|総合点|偏差値/);
});

test("keeps the simulator accessible and removes starter assets", async () => {
  const [page, layout, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(page, /aria-pressed=/);
  assert.match(page, /role="img"/);
  assert.match(page, /aria-labelledby="be-title be-desc"/);
  assert.match(page, /aria-labelledby="ec-title ec-desc"/);
  assert.match(page, /Math\.pow\(1 - costReductionRate \/ 100, 4\)/);
  assert.doesNotMatch(page, /label="習熟率"/);
  assert.match(layout, /<html lang="ja">/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("../app/_sites-preview/SkeletonPreview.tsx", import.meta.url)));
});
