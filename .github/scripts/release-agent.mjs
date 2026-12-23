// agent/ のスキルを、release ブランチ・タグ・GitHub のリリースに出す。
//
//   node .github/scripts/release-agent.mjs [--dry-run] [--level minor|major]
//
// 配っている中身と HEAD の中身が違うときだけ、次の版を出す。--level を付けると、同じでも出す。
// 版の番号は、出すときにここで書き込む。main のファイルには番号を書かない（書き忘れと食い違いをなくすため）。
// 途中で失敗しても、もう一度動かせば続きから直る。
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const BRANCH = "release";
const MANIFEST = "agent/.claude-plugin/plugin.json";
// 配るもの。.github/ は入れない（workflow を含むコミットは、Actions の権限では push できないことがある）
const PATHS = ["agent/.claude-plugin", "agent/skills", "LICENSE", "LICENSE-CONTENT.md"];
// タグを使って checker の action を参照している人のために、checker/ もタグに入れる。これだけが変わっても、版は出さない
const EXTRA = "checker";
const README = `# Code for Security: 配布用のブランチ

スキルを配るためのブランチです。CI が main から作るので、直接変えないでください。

入れ方と直し方は [main ブランチ](https://github.com/codeforjapan/code4security/tree/main/agent) を見てください。
`;

const git = (args, opts = {}) => execFileSync("git", args, { encoding: "utf8", ...opts }).trim();
const blob = (text) => git(["hash-object", "-w", "--stdin"], { input: text });
const show = (rev, path) => execFileSync("git", ["show", `${rev}:${path}`], { encoding: "utf8" });

export function nextVersion(versions, level = "minor") {
  const sorted = versions.map((v) => v.split(".").map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  const [major, minor] = sorted.at(-1) ?? [0, 0];
  return level === "major" ? `${major + 1}.0.0` : `${major}.${minor + 1}.0`;
}

export function stampSkill(text, version) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error("SKILL.md の先頭に、--- で囲んだ欄がありません");
  const extra = [...m[1].matchAll(/^([\w-]+)\s*:/gm)].map((k) => k[1]).filter((k) => !["name", "description"].includes(k));
  if (extra.length) throw new Error(`SKILL.md の先頭には name と description だけを書いてください（${extra.join("・")} があります）。版は、出すときに書き込みます`);
  return `---\n${m[1]}\nmetadata:\n  version: "${version}"\n---\n${text.slice(m[0].length)}`;
}

export function stampManifest(text, version) {
  const { version: written, name, ...rest } = JSON.parse(text);
  if (written !== undefined) throw new Error(`${MANIFEST} に version を書かないでください。版は、出すときに書き込みます`);
  return `${JSON.stringify({ name, version, ...rest }, null, 2)}\n`;
}

// 配るファイルだけの tree を作り、版を書き込む。作業ツリーは変えない
function buildTree(version) {
  const dir = mkdtempSync(join(tmpdir(), "release-agent-"));
  const env = { ...process.env, GIT_INDEX_FILE: join(dir, "index") };
  try {
    const entries = git(["ls-tree", "-r", "-z", "HEAD", "--", ...PATHS, EXTRA]).split("\0").filter(Boolean).map((line) => {
      const [meta, path] = line.split("\t");
      const [mode, , sha] = meta.split(" ");
      if (path === MANIFEST) return [mode, blob(stampManifest(show("HEAD", path), version)), path];
      if (/^agent\/skills\/[^/]+\/SKILL\.md$/.test(path)) return [mode, blob(stampSkill(show("HEAD", path), version)), path];
      return [mode, sha, path];
    });
    const paths = entries.map((e) => e[2]);
    if (!paths.includes(MANIFEST) || !paths.some((p) => p.endsWith("/SKILL.md"))) throw new Error("配るスキルか plugin.json が見つかりません");
    entries.push(["100644", blob(README), "README.md"]);
    git(["update-index", "-z", "--index-info"], { env, input: entries.map(([m, s, p]) => `${m} ${s}\t${p}\0`).join("") });
    return git(["write-tree"], { env });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function remoteState() {
  const refs = git(["ls-remote", "origin"]).split("\n").map((l) => l.split("\t"));
  const versions = refs.map(([, r]) => r.match(/^refs\/tags\/v(\d+\.\d+\.\d+)$/)?.[1]).filter(Boolean);
  if (!refs.some(([, r]) => r === `refs/heads/${BRANCH}`)) return { versions };
  git(["fetch", "--quiet", "--no-tags", "origin", `refs/heads/${BRANCH}`]);
  const commit = git(["rev-parse", "FETCH_HEAD"]);
  return { versions, commit, current: JSON.parse(show(commit, MANIFEST)).version };
}

const trailer = (commit, key) => git(["log", "-1", `--format=%(trailers:key=${key},valueonly)`, commit]);

function notes(from) {
  const log = from ? git(["log", "--no-merges", "--format=- %s (%h)", `${from}..HEAD`, "--", ...PATHS]) : "";
  return `${log || "- スキルを配布用の形にまとめた"}\n\n入れ方と新しくする方法: https://github.com/codeforjapan/code4security/blob/main/docs/checkup-session.md`;
}

// タグに GitHub のリリースがあり、それが最新になっているかを確かめ、違えば直す（gh skill は最新のリリースを入れる）
function ensureRelease(version, body) {
  const tag = `v${version}`;
  const gh = (args) => execFileSync("gh", args, { encoding: "utf8" }).trim();
  const releases = JSON.parse(gh(["release", "list", "--limit", "100", "--json", "tagName,isLatest"]));
  const found = releases.find((r) => r.tagName === tag);
  if (!found) gh(["release", "create", tag, "--verify-tag", "--latest", "--title", tag, "--notes", body]);
  else if (!found.isLatest) gh(["release", "edit", tag, "--latest"]);
}

export function main(argv) {
  const dryRun = argv.includes("--dry-run");
  const level = argv.includes("--level") ? argv[argv.indexOf("--level") + 1] : undefined;
  if (level !== undefined && !["minor", "major"].includes(level)) throw new Error("--level は minor か major です");

  const { versions, commit, current } = remoteState();
  const head = git(["rev-parse", "HEAD"]);
  const from = commit && trailer(commit, "Source");
  const same = commit && spawnSync("git", ["diff", "--quiet", buildTree(current), commit, "--", ".", `:!${EXTRA}`]).status === 0;
  // 同じ頼みのやり直しなら、番号をもう一度上げずに、続きだけをする
  const retry = level && from === head && trailer(commit, "Level") === level;
  if (same && (!level || retry)) {
    console.log(`配っている v${current} は、main と同じ中身です`);
    if (!dryRun) ensureRelease(current, notes());
    return current;
  }
  const version = nextVersion(current ? [...versions, current] : versions, level);
  const tree = buildTree(version);
  if (dryRun) {
    console.log(`マージすると v${version} を出します（今配っているのは ${current ? `v${current}` : "なし"}）`);
    return version;
  }
  // 前に失敗した古い実行をやり直しても、古い中身を新しい版として出さない
  if (from && spawnSync("git", ["merge-base", "--is-ancestor", from, "HEAD"]).status !== 0) {
    throw new Error(`v${current} のもとになったコミット（${from}）が、今のコミット（${head}）に入っていません。最新の main で、workflow を新しく動かしてください`);
  }
  const body = notes(from);
  const release = git(["commit-tree", tree, ...(commit ? ["-p", commit] : []), "-m", `v${version}`, "-m", `Source: ${head}\nLevel: ${level ?? "auto"}`]);
  // ブランチとタグは、両方とも出るか、両方とも出ないかのどちらかにする
  git(["push", "--quiet", "--atomic", "origin", `${release}:refs/heads/${BRANCH}`, `${release}:refs/tags/v${version}`]);
  ensureRelease(version, body);
  console.log(`v${version} を出しました`);
  return version;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const version = main(process.argv.slice(2));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`);
}
