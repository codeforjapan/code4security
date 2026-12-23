// release-agent.mjs のテスト: node --test .github/scripts/release-agent.test.mjs
// 本物のリポジトリには触らない。手元に作ったリモートと、にせの gh で動かす
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { nextVersion, stampManifest, stampSkill } from "./release-agent.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SCRIPT = fileURLToPath(new URL("./release-agent.mjs", import.meta.url));
const SKILL = "agent/skills/security-checkup/SKILL.md";
const FAKE_GH = `#!/usr/bin/env node
const fs = require("fs"), f = process.env.FAKE_GH_STATE, a = process.argv.slice(2);
const s = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : [];
if (a[1] === "list") console.log(JSON.stringify(s));
else {
  if (process.env.FAKE_GH_FAIL) process.exit(1);
  s.forEach((r) => (r.isLatest = false));
  const r = s.find((x) => x.tagName === a[2]);
  if (r) r.isLatest = true; else s.push({ tagName: a[2], isLatest: true });
  fs.writeFileSync(f, JSON.stringify(s));
}`;

function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), "release-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const work = join(dir, "work"), state = join(dir, "releases.json");
  const id = { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" };
  mkdirSync(join(dir, "bin"));
  writeFileSync(join(dir, "bin/gh"), FAKE_GH);
  chmodSync(join(dir, "bin/gh"), 0o755);
  const env = { ...process.env, ...id, FAKE_GH_STATE: state, GITHUB_OUTPUT: "", PATH: join(dir, "bin") + delimiter + process.env.PATH };
  const git = (...a) => execFileSync("git", a, { cwd: work, env, encoding: "utf8" }).trim();
  execFileSync("git", ["init", "-q", "--bare", join(dir, "origin.git")]);
  mkdirSync(work);
  git("init", "-q", "-b", "main");
  git("remote", "add", "origin", join(dir, "origin.git"));
  for (const p of ["agent", "checker", "LICENSE", "LICENSE-CONTENT.md"]) cpSync(join(ROOT, p), join(work, p), { recursive: true });
  const commit = () => { git("add", "-A"); git("commit", "-qm", "change"); };
  commit();
  git("tag", "v0.2.0");
  git("push", "-q", "origin", "main", "v0.2.0");
  const run = (args = [], extra = {}) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: work, env: { ...env, ...extra }, encoding: "utf8" });
  const remote = (ref, path) => { git("fetch", "-q", "--tags", "origin", "+refs/heads/*:refs/remotes/origin/*"); return git("show", `${ref}:${path}`); };
  const edit = (path) => { writeFileSync(join(work, path), readFileSync(join(work, path), "utf8") + "\n変更\n"); commit(); };
  const releases = () => (existsSync(state) ? JSON.parse(readFileSync(state, "utf8")) : []);
  return { git, run, remote, edit, releases, state };
}
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r.stdout; };

test("次の版は、いちばん大きい番号から決める", () => {
  assert.equal(nextVersion([]), "0.1.0");
  assert.equal(nextVersion(["0.9.0", "0.10.0", "0.2.0"]), "0.11.0");
  assert.equal(nextVersion(["0.10.3"], "major"), "1.0.0");
});

test("main のファイルに版が書いてあれば止まる", () => {
  assert.throws(() => stampManifest('{"name":"a","version":"1.0.0"}', "0.3.0"), /version/);
  assert.throws(() => stampSkill("---\nname: a\nmetadata:\n  version: x\n---\n", "0.3.0"), /metadata/);
  assert.throws(() => stampSkill("---\nname: a\nversion: 9.9.9\n---\n", "0.3.0"), /version/);
});

test("marketplace.json は release ブランチを配る", () => {
  const { plugins } = JSON.parse(readFileSync(join(ROOT, ".claude-plugin/marketplace.json"), "utf8"));
  assert.deepEqual(plugins.map((p) => [p.version, p.source]), [[undefined, { source: "git-subdir", url: "https://github.com/codeforjapan/code4security.git", path: "agent", ref: "release" }]]);
});

test("タグ・ブランチ・リリース・ファイルの中の版がそろう", (t) => {
  const r = setup(t);
  ok(r.run());
  assert.equal(JSON.parse(r.remote("v0.3.0", "agent/.claude-plugin/plugin.json")).version, "0.3.0");
  assert.match(r.remote("origin/release", SKILL), /\nmetadata:\n {2}version: "0\.3\.0"\n---\n/);
  assert.equal(r.git("rev-parse", "v0.3.0"), r.git("rev-parse", "origin/release"));
  assert.deepEqual(r.releases(), [{ tagName: "v0.3.0", isLatest: true }]);
  assert.doesNotMatch(r.git("ls-tree", "-r", "--name-only", "v0.3.0"), /agent\/test|\.github/);
  assert.equal(r.git("status", "--porcelain"), "");
});

test("中身が同じなら出さず、変われば次の版を出す", (t) => {
  const r = setup(t);
  ok(r.run());
  r.edit("agent/test/render.test.mjs");
  assert.match(ok(r.run()), /同じ中身/);
  r.edit(SKILL);
  ok(r.run());
  assert.match(r.remote("origin/release", SKILL), /0\.4\.0[\s\S]*変更/);
  assert.deepEqual(r.releases().filter((x) => x.isLatest), [{ tagName: "v0.4.0", isLatest: true }]);
  ok(r.run(["--level", "major"]));
  assert.match(r.remote("v1.0.0", SKILL), /version: "1\.0\.0"/);
});

test("古いコミットからは出さない", (t) => {
  const r = setup(t);
  const old = r.git("rev-parse", "HEAD");
  r.edit(SKILL);
  ok(r.run());
  r.git("checkout", "-q", old);
  const res = r.run();
  assert.notEqual(res.status, 0);
  assert.match(res.stderr, /最新の main/);
  assert.equal(r.git("ls-remote", "origin", "refs/tags/v0.4.0"), "");
});

test("major が途中で失敗しても、やり直しで番号をもう一度上げない", (t) => {
  const r = setup(t);
  ok(r.run());
  assert.notEqual(r.run(["--level", "major"], { FAKE_GH_FAIL: "1" }).status, 0);
  ok(r.run(["--level", "major"]));
  assert.deepEqual(r.releases().filter((x) => x.isLatest), [{ tagName: "v1.0.0", isLatest: true }]);
  assert.equal(r.git("ls-remote", "origin", "refs/tags/v2.0.0"), "");
});

test("checker/ はタグに入るが、それだけが変わっても版は出さない", (t) => {
  const r = setup(t);
  ok(r.run());
  assert.ok(r.remote("v0.3.0", "checker/action.yml"));
  r.edit("checker/README.md");
  assert.match(ok(r.run()), /同じ中身/);
});

test("リリースを作るところで失敗しても、もう一度動かせば直る", (t) => {
  const r = setup(t);
  assert.notEqual(r.run([], { FAKE_GH_FAIL: "1" }).status, 0);
  assert.deepEqual(r.releases(), []);
  ok(r.run());
  assert.deepEqual(r.releases(), [{ tagName: "v0.3.0", isLatest: true }]);
  writeFileSync(r.state, JSON.stringify([{ tagName: "v0.2.0", isLatest: true }, { tagName: "v0.3.0", isLatest: false }]));
  ok(r.run());
  assert.equal(r.releases().find((x) => x.isLatest).tagName, "v0.3.0");
});

test("--dry-run は何も出さない", (t) => {
  const r = setup(t);
  assert.match(ok(r.run(["--dry-run"])), /v0\.3\.0/);
  assert.equal(r.git("ls-remote", "origin", "refs/heads/release"), "");
  assert.deepEqual(r.releases(), []);
});
