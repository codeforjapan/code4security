// security-checkup の scripts/render.mjs のテスト: node --test agent/test/render.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { LABELS, markdown, parse, render } from "../skills/security-checkup/scripts/render.mjs";

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const todo = (fields = {}, body = "本文") =>
  `---\n${Object.entries({ title: "main ブランチを守る", priority: "high", status: "todo", updated: "2026-12-19", ...fields }).map(([k, v]) => `${k}: ${v}`).join("\n")}\n---\n\n${body}\n`;
const ok = (text, file = "a.md") => {
  const errors = [];
  const t = parse(text, file, errors);
  assert.deepEqual(errors, []);
  return t;
};
const errorsOf = (text) => {
  const errors = [];
  parse(text, "a.md", errors);
  return errors;
};
// .code4security/ と同じ形のフォルダを作り、写したスクリプトを動かす
const run = (t, files) => {
  const dir = mkdtempSync(join(tmpdir(), "c4s-"));
  t.after(() => rmSync(dir, { recursive: true }));
  mkdirSync(join(dir, "todo"));
  copyFileSync(at("../skills/security-checkup/scripts/render.mjs"), join(dir, "render.mjs"));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, "todo", name), text);
  return { dir, ...spawnSync(process.execPath, [join(dir, "render.mjs")], { encoding: "utf8" }) };
};

test("先頭の欄を読む", () => {
  const t = ok(todo({ title: '"a: b #1"', tracking: '["[#12](https://example.com/12)", "返事待ち, 2 件"]', owner: "" }));
  assert.equal(t.title, "a: b #1");
  assert.deepEqual(t.tracking, ["[#12](https://example.com/12)", "返事待ち, 2 件"]);
  assert.equal(t.owner, "");
  assert.equal(t.body, "本文");
  assert.equal(ok(todo().replaceAll("\n", "\r\n")).status, "todo");
  assert.deepEqual(ok(todo({ tracking: "[]" })).tracking, []);
});

test("誤りをまとめて出す", () => {
  const errors = errorsOf("---\ntitle: a\npriority: 高\nstatus: 完了\nowenr: x\nupdated: 12/19\n---\n");
  assert.equal(errors.length, 4);
  for (const word of ["owenr", "status", "priority", "updated"]) assert.ok(errors.some((e) => e.includes(word)), word);
  assert.equal(errorsOf("欄がない").length, 1);
  assert.equal(errorsOf(todo({ item: "独自" })).length, 1);
  assert.equal(errorsOf("---\nowner: x\n---\n").length, 4); // title・status・priority・updated
});

test("スキルの出力の形にある見本を読める", () => {
  const sample = readFileSync(at("../skills/security-checkup/references/output.md"), "utf8").match(/\n(---\ntitle:[\s\S]*?\n---\n)/)[1];
  const t = ok(sample);
  assert.equal(t.item, "repo-protection");
  assert.equal(t.tracking.length, 2);
});

test("本文の Markdown を HTML にする", () => {
  assert.equal(markdown("## 見出し"), "<h3>見出し</h3>");
  assert.equal(markdown("- a\n  - b\n- c"), "<ul><li>a\n<ul><li>b</li></ul></li><li>c</li></ul>");
  assert.equal(markdown("1. a\n\n2. b"), "<ol><li>a</li><li>b</li></ol>");
  assert.equal(markdown("- a\n続き"), "<ul><li>a<br>続き</li></ul>");
  const code = markdown("1. a\n   ```sh\n   x\n     y\n   ```\n2. b");
  assert.match(code, /^<ol><li>a\n<div class="cmd"><pre>x\n  y<\/pre>/);
  assert.match(code, /<li>b<\/li><\/ol>$/);
  assert.match(markdown("| a | b |\n|---|---|\n| 1 | `x` |"), /<th>a<\/th><th>b<\/th>.*<td>1<\/td><td><code>x<\/code><\/td>/);
  assert.match(markdown("```\n閉じていない"), /<pre>閉じていない<\/pre>/);
  assert.equal(markdown("> a"), "<blockquote><p>a</p></blockquote>");
  assert.equal(markdown("- [ ] a\n- [x] b"), "<ul><li>☐ a</li><li>☑ b</li></ul>");
});

test("コードは、空行もタブもそのまま残す", () => {
  const pre = (md) => markdown(md).match(/<pre>([^<]*)<\/pre>/)[1];
  const list = "1. a\n   ```yaml\n   on:\n     push:\n\n\n   jobs:\n   ```\n\n2. b\n\n## 次";
  assert.equal(pre(list), "on:\n  push:\n\n\njobs:");
  assert.match(markdown(list), /<li>b<\/li><\/ol>\n<h3>次<\/h3>$/);
  assert.equal(pre("```make\nall:\n\techo hi\n```"), "all:\n\techo hi");
  assert.equal(pre("- a\n\t```make\n\tall:\n\t\techo hi\n\t```"), "all:\n\techo hi");
  assert.equal(pre("- ```sh\n  x\n  ```"), "x");
  assert.equal(markdown("- a\n\n\n  続き\n- b"), "<ul><li>a\n<p>続き</p></li><li>b</li></ul>");
});

test("行の中のコードを、太字・リンク・囲みのコードと取り違えない", () => {
  assert.equal(markdown("[`x`](https://example.com/a)"), '<p><a href="https://example.com/a" rel="noreferrer"><code>x</code></a></p>');
  assert.equal(markdown("**`a` を b**、**c**"), "<p><strong><code>a</code> を b</strong>、<strong>c</strong></p>");
  assert.equal(markdown("`**a**` と `[b](https://example.com)`"), "<p><code>**a**</code> と <code>[b](https://example.com)</code></p>");
  assert.equal(markdown("```gh api``` を動かす\n\n## 次"), "<p><code>gh api</code> を動かす</p>\n<h3>次</h3>");
});

test("引用符の中の引用符を読み、閉じ忘れは誤りにする", () => {
  const t = ok(todo({ title: String.raw`"a \"b\" c"`, tracking: String.raw`["a \"b, c\" d", 'it''s', e]` }));
  assert.equal(t.title, 'a "b" c');
  assert.deepEqual(t.tracking, ['a "b, c" d', "it's", "e"]);
  assert.equal(errorsOf(todo({ title: '"閉じ忘れ' })).length, 1);
  assert.equal(errorsOf(todo({ tracking: '["a, b]' })).length, 1);
});

test("ToDo に書かれた HTML やスクリプトを動かさない", () => {
  const evil = '<img src=x onerror=alert(1)></script><script>alert(1)</script>';
  const html = render([ok(todo({ title: evil, owner: evil, tracking: '["[x](javascript:alert(1))"]' }, `${evil}\n\n[y](javascript:alert(1)) \`${evil}\`\n\n\`\`\`\n${evil}\n\`\`\``), 'a"><b>.md')], evil);
  assert.ok(!html.includes("<img"));
  assert.ok(!html.includes("<script>alert"));
  assert.ok(!html.includes('href="javascript'));
  assert.ok(!html.includes("<b>.md"));
});

test("外部と通信せず、画面のスクリプトだけを許す", () => {
  const html = render([ok(todo())], "2026-12-22 18:00");
  const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(csp, /^default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-/);
  const js = html.split("<script>")[1].split("</script>")[0];
  assert.ok(csp.includes(createHash("sha256").update(js).digest("base64")));
  new Function(js); // 構文の誤りがないこと
  assert.ok(!/<(link|img|iframe|script src)/.test(html));
});

test("優先度と order の順に並べ、残りを数える", () => {
  const list = [
    ok(todo({ title: "低", priority: "low", order: 1 }), "1.md"),
    ok(todo({ title: "高の 2", order: 2 }), "2.md"),
    ok(todo({ title: "高の 1", order: 1, status: "done" }), "3.md"),
  ];
  const html = render(list, "");
  assert.deepEqual([...html.matchAll(/<span class="t">([^<]+)/g)].map((m) => m[1]), ["高の 1", "高の 2", "低"]);
  assert.match(html, /data-s="open"[^>]*><b>2<\/b>/);
  assert.equal(html.match(/data-prompt="/g).length, 2); // 済んだ ToDo にはプロンプトを出さない
});

test("役割を読み、一覧に出して絞り込めるようにする", () => {
  assert.equal(ok(todo({ role: "admin" })).role, "admin");
  assert.equal(errorsOf(todo({ role: "情シス" })).length, 1);
  const html = render([ok(todo({ role: "both" })), ok(todo(), "b.md")], "");
  assert.match(html, /data-r="both"/);
  assert.match(html, /<span class="r"><span data-i="r_both">両方/);
  assert.match(html, /<span class="r none">/); // 役割の欄がない前の版の ToDo も読める
  assert.match(html, /<select id="ro"/);
});

test("担当と追跡先の両方がある、高・中の残りの ToDo だけをアサイン済みと数える", () => {
  const set = { owner: "佐藤", tracking: '["#12"]' };
  const html = render([
    ok(todo(set), "1.md"),
    ok(todo({ ...set, priority: "medium", owner: "" }), "2.md"),
    ok(todo({ ...set, tracking: "[]" }), "3.md"),
    ok(todo({ ...set, priority: "low" }), "4.md"),
    ok(todo({ ...set, status: "done" }), "5.md"),
  ], "");
  assert.match(html, /data-i="assigned" data-t="1 \/ 3"/);
  assert.ok(!render([ok(todo({ priority: "low" }))], "").includes('data-i="assigned"'));
});

test("日本語と英語のラベルがそろい、ToDo の言語で開く", () => {
  assert.deepEqual(Object.keys(LABELS.ja), Object.keys(LABELS.en));
  assert.match(render([ok(todo())], ""), /<html lang="ja">/);
  const en = render([ok(todo({ title: "Protect the main branch" }, "Body"))], "");
  assert.match(en, /<html lang="en">/);
  for (const [, key] of en.matchAll(/data-i="(\w+)"/g)) assert.ok(LABELS.en[key], key);
});

test("写したスクリプトを動かすと、index.html だけができる", (t) => {
  const r = run(t, { "a.md": todo(), "memo.txt": "読まない" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /残り 1 件/);
  assert.deepEqual(readdirSync(r.dir).sort(), ["index.html", "render.mjs", "todo"]);
});

test("誤りがあれば index.html を作らない", (t) => {
  const r = run(t, { "a.md": todo({ status: "完了" }), "b.md": "欄がない" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /todo\/a\.md: status/);
  assert.match(r.stderr, /todo\/b\.md/);
  assert.ok(!existsSync(join(r.dir, "index.html")));
});

test("写さずに動かしたら、やり方を伝えて止まる", () => {
  const r = spawnSync(process.execPath, [at("../skills/security-checkup/scripts/render.mjs")], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /\.code4security/);
});
