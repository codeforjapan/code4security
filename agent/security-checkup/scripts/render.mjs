// ToDo（todo/*.md）を読み、一覧の index.html を作る。security-checkup のスキルが .code4security/ に写して使う。
//
//   node .code4security/render.mjs
//
// 依存パッケージは使わず、外部と通信しない。読むのは todo/ の .md、書くのは index.html だけ。
// 先頭の欄の書き方は、スキルの references/output.md を見る。
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// front matter に書く値。画面のラベルは LABELS で言語ごとに出し分ける
const STATUSES = ["todo", "partial", "unverified", "risk_accepted", "not_applicable", "done"];
const PRIORITIES = ["high", "medium", "low"];
const EFFORTS = ["small", "medium", "large"];
const ROLES = ["engineer", "admin", "both"];
const KEYS = ["title", "priority", "order", "status", "effort", "item", "role", "tracking", "owner", "updated"];
const CLOSED = ["done", "not_applicable", "risk_accepted"];

export const LABELS = {
  ja: {
    h1a: "セキュリティ点検の ", h1b: "ToDo", list: "ToDo の一覧",
    meta: "{t} に todo/ から生成。直すときは Markdown を直して、作り直してください。",
    warn: "まだ対策していない穴の一覧です。公開の場所に置かないでください。",
    open: "残り", all: "すべて", todo: "未着手", partial: "一部済み", unverified: "未確認",
    risk_accepted: "リスクを受け入れる", not_applicable: "対象外", done: "済み",
    c_priority: "優先度", c_todo: "ToDo", c_status: "状態", c_role: "役割", c_tracking: "追跡先", c_owner: "担当", c_updated: "更新日",
    p_high: "高", p_medium: "中", p_low: "低", e_small: "小", e_medium: "中", e_large: "大",
    r_engineer: "エンジニア", r_admin: "管理", r_both: "両方", assigned: "優先度が高・中の残りの ToDo のうち、担当と追跡先が決まったもの: {t}",
    f_priority: "優先度: すべて", f_role: "役割: すべて", f_owner: "担当: すべて", effort: "作業の量", item: "Starter の項目",
    none: "なし", unassigned: "未定", empty: "当てはまる ToDo はありません。",
    custom: "独自（Starter の項目の外）", copy: "コピー", copy_prompt: "プロンプトをコピー", copied: "コピーしました", copy_failed: "コピーできませんでした",
    prompt: ".code4security/todo/{file} を読んでください。\n{ref}「やること」を進めてください。ファイルや設定を変える前に、差分か実行するコマンドを見せて、承認を待ってください。\n終わったら「済んだかの確かめ方」で確かめ、.code4security/README.md の「進め方」に従って記録してください。",
    prompt_ref: "Starter の項目「{item}」のファイル（https://github.com/codeforjapan/code4security/tree/<版>/agent/security-checkup/references/items/ の中）も読んでください。<版> は、.code4security/README.md の「Starter の版」に置き換えます。\n",
  },
  en: {
    h1a: "Security checkup ", h1b: "to-dos", list: "To-do list",
    meta: "Generated from todo/ at {t}. To make changes, edit the Markdown and regenerate.",
    warn: "This lists security gaps that are not fixed yet. Do not put it anywhere public.",
    open: "Remaining", all: "All", todo: "Not started", partial: "Partly done", unverified: "Unverified",
    risk_accepted: "Risk accepted", not_applicable: "Not applicable", done: "Done",
    c_priority: "Priority", c_todo: "To-do", c_status: "Status", c_role: "Role", c_tracking: "Tracked in", c_owner: "Owner", c_updated: "Updated",
    p_high: "High", p_medium: "Medium", p_low: "Low", e_small: "Small", e_medium: "Medium", e_large: "Large",
    r_engineer: "Engineer", r_admin: "Admin", r_both: "Both", assigned: "Remaining high and medium to-dos with an owner and a tracking place: {t}",
    f_priority: "Priority: all", f_role: "Role: all", f_owner: "Owner: all", effort: "Effort", item: "Starter item",
    none: "None", unassigned: "Unassigned", empty: "No matching to-dos.",
    custom: "Custom (outside Starter)", copy: "Copy", copy_prompt: "Copy prompt", copied: "Copied", copy_failed: "Could not copy",
    prompt: "Read .code4security/todo/{file}.\n{ref}Then carry out the steps it lists. Before changing any file or setting, show me the diff or the command and wait for my approval.\nWhen finished, check the result the way the file describes, and record it by following the instructions in .code4security/README.md.",
    prompt_ref: "Also read the file for the Starter item \"{item}\" (in https://github.com/codeforjapan/code4security/tree/<version>/agent/security-checkup/references/items/). Replace <version> with the Starter version recorded in .code4security/README.md.\n",
  },
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// "…" の中の \" と、'…' の中の '' は、引用符そのものとして読む（YAML と同じ）
const QUOTED = /"(?:\\.|[^"\\])*"|'(?:''|[^'])*'/;
const unquote = (s) => {
  const v = s.trim();
  if (!new RegExp(`^(?:${QUOTED.source})$`).test(v)) return v;
  return v[0] === '"' ? v.slice(1, -1).replace(/\\(["\\])/g, "$1") : v.slice(1, -1).replaceAll("''", "'");
};
const badQuote = (s) => /^\s*["']/.test(s) && !new RegExp(`^\\s*(?:${QUOTED.source})\\s*$`).test(s);

// front matter は「キー: 値」と「キー: [値, 値]」だけを受け付ける。誤りは止まらずに errors に集める
export function parse(text, file, errors = []) {
  const err = (ja, en) => errors.push(`todo/${file}: ${ja} / ${en}`);
  const m = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---(?:\n([\s\S]*))?$/);
  const t = { file, body: (m?.[2] ?? "").trim(), tracking: [] };
  if (!m) {
    err("先頭に --- で囲んだ欄がありません", "missing front matter");
    return t;
  }
  const seen = new Set();
  for (const line of m[1].split("\n")) {
    if (!line.trim()) continue;
    const kv = line.match(/^(\w+):(?:\s+(.*))?$/);
    if (!kv) { err(`読めない行です「${line}」`, "cannot read this line"); continue; }
    const [, key, raw = ""] = kv;
    if (!KEYS.includes(key)) { err(`${key} という欄はありません`, `unknown field (allowed: ${KEYS.join(", ")})`); continue; }
    if (seen.has(key)) err(`${key} が 2 回あります`, "duplicate field");
    seen.add(key);
    const list = raw.trim().match(/^\[(.*)\]$/);
    const values = key === "tracking" && list ? list[1].match(new RegExp(`\\s*(?:(?:${QUOTED.source})\\s*(?=,|$)|[^,]+)`, "g")) ?? [] : [raw];
    if (values.some(badQuote)) err(`${key} の引用符が閉じていません`, "unbalanced quotes");
    if (key === "tracking") t.tracking = values.map(unquote).filter(Boolean);
    else t[key] = unquote(raw);
  }
  if (!t.title) err("title がありません", "title is required");
  for (const [key, allowed, required] of [["status", STATUSES, true], ["priority", PRIORITIES, true], ["effort", EFFORTS, false], ["role", ROLES, false]]) {
    if (!t[key]) { if (required) err(`${key} がありません`, `${key} is required (${allowed.join(", ")})`); }
    else if (!allowed.includes(t[key])) err(`${key} に「${t[key]}」は使えません`, `use one of: ${allowed.join(", ")}`);
  }
  if (t.order && !/^\d+$/.test(t.order)) err("order は数字にします", "order must be a number");
  if (!t.updated) err("updated がありません", "updated is required");
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(t.updated)) err("updated は 2026-12-19 のように書きます", "updated must be YYYY-MM-DD");
  if (t.item && !/^[a-z0-9-]+$/.test(t.item)) err("item は Starter の項目の ID か custom にします", "item must be a Starter item ID or custom");
  return t;
}

// 文字はすべてエスケープしてから、コード・太字・http(s) のリンクだけを戻す。ほかのリンクは文字だけにする
function inline(s) {
  // コードは先に抜き出し、太字とリンクを戻したあとで入れ直す。中の記号を取り違えないため
  const codes = [];
  const text = s.replaceAll("\0", "").replace(/(?<!`)(`+)(?!`)(.*?[^`])\1(?!`)/g, (_, _ticks, code) => `\0${codes.push(code.trim()) - 1}\0`);
  return esc(text)
    .replace(/\[([^\]]+)\]\(([^)\s\0]+)\)/g, (_, label, url) => (/^https?:\/\//.test(url) ? `<a href="${url}" rel="noreferrer">${label}</a>` : label))
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\0(\d+)\0/g, (_, n) => `<code>${esc(codes[n])}</code>`);
}

// 囲みのコードの始まり。同じ行にまた ` があれば、行の中のコードなので含めない
const FENCE = /^(`{3,}(?=[^`]*$)|~{3,})/;
const fenceOf = (line) => line.trimStart().match(FENCE)?.[1];
const closes = (line, fence) => line.trim().startsWith(fence) && /^(`+|~+)$/.test(line.trim());
// 字下げの幅。タブは 4 文字と数える
const indent = (line) => [...line.match(/^\s*/)[0]].reduce((n, c) => n + (c === "\t" ? 4 : 1), 0);
const dedent = (line, width) => {
  let i = 0;
  for (let n = 0; n < width && /\s/.test(line[i] ?? ""); i++) n += line[i] === "\t" ? 4 : 1;
  return line.slice(i);
};
const ITEM = /^([-*]|\d+[.)])\s+(.*)$/;
const cells = (line) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => inline(c.trim().replaceAll("\\|", "|")));

// ToDo の本文に出てくる形（見出し・箇条書き・表・コード・引用・段落）だけを HTML にする
export function markdown(src) {
  const lines = src.split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = fenceOf(line);
    const h = line.match(/^#{1,6}\s+(.+)$/);
    const li = line.match(ITEM);
    if (!line.trim()) i++;
    else if (fence) {
      const code = [];
      for (i++; i < lines.length && !closes(lines[i], fence); i++) code.push(dedent(lines[i], indent(line)));
      i++;
      out.push(`<div class="cmd"><pre>${esc(code.join("\n"))}</pre><button type="button" class="js" data-copy hidden aria-live="polite"><span data-i="copy"></span></button></div>`);
    } else if (h) {
      out.push(`<h3>${inline(h[1])}</h3>`);
      i++;
    } else if (li) {
      const ordered = /\d/.test(li[1]);
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(ITEM);
        if (!m || /\d/.test(m[1]) !== ordered) break;
        const rest = [];
        let open = fenceOf(m[2]);
        let pad = Infinity;
        // 字下げした行は、この項目の続き（入れ子の箇条書きやコマンド）として読む。囲みのコードは、閉じるまで続ける
        for (i++; i < lines.length; i++) {
          const l = lines[i];
          if (open) {
            if (closes(l, open)) open = undefined;
          } else if (!l.trim()) {
            let next = i + 1;
            while (next < lines.length && !lines[next].trim()) next++;
            if (!/^\s/.test(lines[next] ?? "")) break;
          } else if (/^\s/.test(l)) {
            pad = Math.min(pad, indent(l));
            open = fenceOf(l);
          } else if (ITEM.test(l) || FENCE.test(l) || /^(#|>|\|)/.test(l) || !lines[i - 1].trim()) break;
          rest.push(l);
        }
        if (pad === Infinity) pad = li[1].length + 1;
        const html = markdown([m[2].replace(/^\[ \] /, "☐ ").replace(/^\[x\] /i, "☑ "), ...rest.map((l) => dedent(l, pad))].join("\n"));
        items.push(`<li>${html.replace(/^<p>([\s\S]*?)<\/p>/, "$1")}</li>`);
        // 項目の間の空行は、同じ箇条書きの続きとして読む
        let next = i;
        while (next < lines.length && !lines[next].trim()) next++;
        if (next > i && ITEM.test(lines[next] ?? "")) i = next;
      }
      const start = ordered && parseInt(li[1], 10) !== 1 ? ` start="${parseInt(li[1], 10)}"` : "";
      out.push(ordered ? `<ol${start}>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`);
    } else if (line.startsWith("|") && /^\|?[\s:|-]+$/.test(lines[i + 1] ?? "") && lines[i + 1].includes("-")) {
      const rows = [];
      for (; i < lines.length && lines[i].startsWith("|"); i++) rows.push(lines[i]);
      const [head, , ...body] = rows;
      out.push(`<div class="table"><table><thead><tr>${cells(head).map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${cells(r).map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
    } else if (line.startsWith(">")) {
      const quote = [];
      for (; i < lines.length && lines[i].startsWith(">"); i++) quote.push(lines[i].replace(/^> ?/, ""));
      out.push(`<blockquote>${markdown(quote.join("\n"))}</blockquote>`);
    } else {
      const para = [line];
      for (i++; i < lines.length && lines[i].trim() && !/^(#{1,6}\s|>|\|)/.test(lines[i]) && !ITEM.test(lines[i]) && !fenceOf(lines[i]); i++) para.push(lines[i]);
      out.push(`<p>${para.map((l) => inline(l.trim())).join("<br>")}</p>`);
    }
  }
  return out.join("\n");
}

// 色と形は CfJ スライド（ハニーイエロー）に合わせる。外部と通信しないので、書体は入っていれば使う
const CSS = `
:root{color-scheme:light;--ink:#1e2a38;--soft:#3d4855;--muted:#5a6573;--line:#d9dee4;--honey:#f2b33d;--ht:#8a5a00;--hth:#5e3e00}
*{box-sizing:border-box}
body{margin:0 auto;max-width:1240px;padding:44px 48px 96px;background:#fff;color:var(--soft);font:500 15px/1.75 "Zen Kaku Gothic New","Hiragino Sans","Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif}
.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:40px}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;color:var(--ink)}
.brand::before{content:"";width:14px;height:14px;border-radius:50%;background:var(--honey)}
button,select{font:inherit;color:inherit;background:none;border:0;border-radius:0;cursor:pointer}
.lang{display:flex;gap:16px}
.lang button{padding:6px 2px;color:var(--muted);border-bottom:3px solid transparent}
.lang [aria-pressed=true]{color:var(--ink);font-weight:700;border-color:var(--honey)}
h1{font-size:clamp(28px,4vw,42px);line-height:1.35;color:var(--ink);margin:0 0 14px}
.meta{margin:0;color:var(--muted);font-size:14px}.warn{margin:0;color:var(--ht);font-weight:700;font-size:14px}
.counts{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:20px;margin:40px 0 44px}
.counts button{display:flex;flex-direction:column;text-align:left;padding:10px 0 0;border-top:3px solid var(--line);color:var(--muted);font-size:14px;line-height:1.5}
.counts b{font-size:38px;line-height:1.2;color:var(--ink);font-variant-numeric:tabular-nums}
.counts button:hover{border-color:var(--muted)}
.counts [aria-pressed=true]{border-color:var(--honey);color:var(--ink);font-weight:700}
.bar{display:flex;align-items:end;gap:20px;margin-bottom:10px}
h2{flex:1;margin:0;font-size:18px;color:var(--ink)}
select{padding:6px 2px;border-bottom:1.5px solid var(--muted);font-size:14px;max-width:100%}
.row,.head{display:grid;grid-template-columns:4.2em minmax(0,1fr) 8.5em 5.5em 12em 6.5em 6.5em;gap:18px;align-items:baseline}
.head{padding:8px 0;border-top:2px solid var(--line);color:var(--muted)}.head span{font-size:13px}
.row{padding:16px 0}details{border-top:1.5px solid var(--line)}
summary{cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}
summary:hover .t{text-decoration:underline;text-decoration-color:var(--honey);text-decoration-thickness:3px;text-underline-offset:5px}
details[open]{border-top-color:var(--honey);border-top-width:3px}
:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
.t{font-size:17px;font-weight:700;color:var(--ink);line-height:1.6}.closed .t{font-weight:500;color:var(--muted)}
.p-high span{font-weight:700;color:var(--ink);background:linear-gradient(transparent 60%,var(--honey) 60%);padding:0 3px}
.p,.s,.r,.k,.o,.d{font-size:14px}.none,.d{color:var(--muted)}.d{font-variant-numeric:tabular-nums}
.body{padding:0 0 36px calc(4.2em + 18px);max-width:900px}
.body h3{font-size:14px;color:var(--ht);margin:22px 0 4px}.body p,.body ul,.body ol{margin:4px 0}.body ul,.body ol{padding-left:1.5em}
.facts{color:var(--muted);font-size:14px;display:flex;flex-wrap:wrap;gap:2px 22px}
a{color:var(--ht);text-underline-offset:3px}a:hover{color:var(--hth)}
code,pre{font:13px/1.6 ui-monospace,Menlo,Consolas,monospace;color:var(--ink);background:#f1f3f5}
code{padding:1px 5px;overflow-wrap:anywhere}pre{padding:12px 14px;overflow-x:auto;margin:6px 0}
.table{overflow-x:auto;margin:6px 0}table{border-collapse:collapse;font-size:14px}th,td{text-align:left;vertical-align:top;padding:6px 16px 6px 0;border-bottom:1.5px solid var(--line)}th{color:var(--ink)}
blockquote{margin:6px 0;padding-left:14px;border-left:3px solid var(--line)}
.cmd{position:relative;margin:6px 0}.cmd pre{margin:0;padding-right:88px}
.cmd button,.ask{border:1.5px solid var(--muted);background:#fff;color:var(--ink);font-size:13px;font-weight:700;line-height:1.5}
.cmd button{position:absolute;top:7px;right:7px;padding:3px 10px}.ask{margin-top:14px;padding:7px 16px}
.cmd button:hover,.ask:hover{border-color:var(--ink);background:#f1f3f5}
#empty{color:var(--muted);padding:24px 0;border-top:1.5px solid var(--line)}
[hidden]{display:none!important}
@media(max-width:820px){body{padding:24px 20px 64px}.head{display:none}.top{margin-bottom:28px}.counts{grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:16px;margin:28px 0}.counts b{font-size:28px}.bar{flex-wrap:wrap}h2{flex-basis:100%}
.row{display:flex;flex-wrap:wrap;gap:2px 14px}.t{flex:1 1 calc(100% - 5em)}.p{width:3.6em}.o.none,.k.none,.r.none{display:none}.body{padding-left:0}}
@media print{.lang,[data-copy],[data-prompt],.bar select{display:none}}
`;

const JS = `
const L=JSON.parse(document.querySelector("#labels").textContent),$=(q)=>[...document.querySelectorAll(q)];
const rows=$("details"),btns=$("[data-s]"),langs=$("[data-lang]"),[pr]=$("#pr"),[ow]=$("#ow"),[ro]=$("#ro"),[empty]=$("#empty");
let s="open";
function setLang(l){
  document.documentElement.lang=l;
  for(const e of $("[data-i]"))e.textContent=L[l][e.dataset.i].replace("{t}",e.dataset.t);
  for(const e of $("[data-a]"))e.setAttribute("aria-label",L[l][e.dataset.a]);
  for(const b of langs)b.setAttribute("aria-pressed",b.dataset.lang===l);
  document.title=L[l].h1a+L[l].h1b;
}
function apply(){
  let n=0;
  for(const r of rows){
    const d=r.dataset;
    const ok=(s==="all"||(s==="open"?d.open==="1":d.st===s))&&(!pr.value||d.p===pr.value)&&(!ro.value||d.r===ro.value||d.r==="both")&&(!ow.value||(ow.value==="-"?!d.o:d.o===ow.value.slice(1)));
    r.hidden=!ok;n+=ok;
  }
  for(const b of btns)b.setAttribute("aria-pressed",b.dataset.s===s);
  empty.hidden=n>0;
}
for(const b of btns)b.onclick=()=>{s=b.dataset.s;apply()};
for(const b of langs)b.onclick=()=>{setLang(b.dataset.lang);try{localStorage.setItem("c4s-lang",b.dataset.lang)}catch{}};
async function copy(b,text){
  let ok=true;
  try{await navigator.clipboard.writeText(text)}
  catch{const a=document.createElement("textarea");a.value=text;document.body.append(a);a.select();ok=document.execCommand("copy");a.remove();b.focus()}
  const e=b.firstElementChild,k=e.dataset.k??=e.dataset.i,show=(i)=>{e.dataset.i=i;e.textContent=L[document.documentElement.lang][i]};
  show(ok?"copied":"copy_failed");clearTimeout(b.timer);b.timer=setTimeout(()=>show(k),1600);
}
function prompt(d){
  const l=L[document.documentElement.lang];
  const ref=d.item?l.prompt_ref.replace("{item}",()=>d.item):"";
  return l.prompt.replace("{file}",()=>d.prompt).replace("{ref}",()=>ref);
}
for(const b of $("[data-copy]"))b.onclick=()=>copy(b,b.previousElementSibling.textContent);
for(const b of $("[data-prompt]"))b.onclick=()=>copy(b,prompt(b.dataset));
pr.onchange=ro.onchange=ow.onchange=apply;
for(const e of $(".js"))e.hidden=false;
let saved;try{saved=localStorage.getItem("c4s-lang")}catch{}
setLang(L[saved]?saved:document.documentElement.lang);
apply();
`;

const isOpen = (t) => !CLOSED.includes(t.status);
// 点検した日の目標: 優先度が高・中の残りの ToDo に、担当と追跡先がある（ADR 0003）
const isAssignTarget = (t) => isOpen(t) && t.priority !== "low";
const isAssigned = (t) => Boolean(t.owner && t.tracking.length);

export function render(todos, now) {
  todos = [...todos].sort((a, b) =>
    PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority) ||
    (Number(a.order) || 999) - (Number(b.order) || 999) || a.file.localeCompare(b.file));
  // 初めの表示は ToDo の言語に合わせる（かながあれば日本語）。画面で切り替えられる
  const lang = !todos.length || todos.some((t) => /[ぁ-んァ-ン]/.test(t.title)) ? "ja" : "en";
  const l = (key, tag = "span", attr = "") => `<${tag} data-i="${key}"${attr}>${LABELS[lang][key].replace("{t}", () => esc(now))}</${tag}>`;
  const targets = todos.filter(isAssignTarget);
  const progress = `${targets.filter(isAssigned).length} / ${targets.length}`;
  const count = (f) => todos.filter(f).length;
  const btn = (key, n) => `<button type="button" data-s="${key}" aria-pressed="false"><b>${n}</b>${l(key)}</button>`;
  const owners = [...new Set(todos.map((t) => t.owner).filter(Boolean))].sort();
  const row = (t) => `
<details class="${isOpen(t) ? "" : "closed"}" data-st="${t.status}" data-p="${t.priority}" data-r="${t.role ?? ""}" data-o="${esc(t.owner ?? "")}" data-open="${isOpen(t) ? 1 : 0}">
<summary class="row"><span class="p p-${t.priority}">${l(`p_${t.priority}`)}</span><span class="t">${esc(t.title)}</span><span class="s">${l(t.status)}</span><span class="r${t.role ? "" : " none"}">${t.role ? l(`r_${t.role}`) : l("unassigned")}</span><span class="k${t.tracking.length ? "" : " none"}">${t.tracking.length ? t.tracking.map(inline).join(" / ") : l("none")}</span><span class="o${t.owner ? "" : " none"}">${t.owner ? esc(t.owner) : l("unassigned")}</span><span class="d">${esc(t.updated ?? "")}</span></summary>
<div class="body"><div class="facts">${t.effort ? `<span>${l("effort")}: ${l(`e_${t.effort}`)}</span>` : ""}${t.item ? `<span>${l("item")}: ${t.item === "custom" ? l("custom") : esc(t.item)}</span>` : ""}<code>todo/${esc(t.file)}</code></div>
${isOpen(t) ? `<button type="button" class="ask js" hidden aria-live="polite" data-prompt="${esc(t.file)}"${t.item && t.item !== "custom" ? ` data-item="${t.item}"` : ""}>${l("copy_prompt")}</button>` : ""}
${markdown(t.body).replaceAll('<span data-i="copy"></span>', l("copy"))}</div>
</details>`;
  const hash = createHash("sha256").update(JS).digest("base64");
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-${hash}'">
<title>${LABELS[lang].h1a}${LABELS[lang].h1b}</title><style>${CSS}</style></head><body>
<div class="top"><span class="brand">Code for Security</span><div class="lang js" hidden><button type="button" data-lang="ja" lang="ja">日本語</button><button type="button" data-lang="en" lang="en">English</button></div></div>
<h1>${l("h1a")}${l("h1b")}</h1>
${l("meta", "p", ` class="meta" data-t="${esc(now)}"`)}
${l("warn", "p", ' class="warn"')}
${targets.length ? `<p class="meta"><span data-i="assigned" data-t="${progress}">${LABELS[lang].assigned.replace("{t}", progress)}</span></p>` : ""}
<div class="counts js" hidden>${btn("open", count(isOpen))}${STATUSES.filter((s) => count((t) => t.status === s)).map((s) => btn(s, count((t) => t.status === s))).join("")}${btn("all", todos.length)}</div>
<div class="bar">${l("list", "h2")}<select id="pr" class="js" data-a="c_priority" hidden>${l("f_priority", "option", ' value=""')}${PRIORITIES.map((p) => l(`p_${p}`, "option", ` value="${p}"`)).join("")}</select>
<select id="ro" class="js" data-a="c_role" hidden>${l("f_role", "option", ' value=""')}${["engineer", "admin"].map((r) => l(`r_${r}`, "option", ` value="${r}"`)).join("")}</select>
<select id="ow" class="js" data-a="c_owner" hidden>${l("f_owner", "option", ' value=""')}${owners.map((o) => `<option value="=${esc(o)}">${esc(o)}</option>`).join("")}${l("unassigned", "option", ' value="-"')}</select></div>
<div class="head">${["priority", "todo", "status", "role", "tracking", "owner", "updated"].map((c) => l(`c_${c}`)).join("")}</div>
${todos.map(row).join("")}
${l("empty", "p", ' id="empty" hidden')}
<script type="application/json" id="labels">${JSON.stringify(LABELS).replaceAll("<", "\\u003c")}</script>
<script>${JS}</script></body></html>
`;
}

function main() {
  // .code4security/ に写して使うので、既定では自分のいるフォルダを見る
  const root = process.argv[2] ?? dirname(fileURLToPath(import.meta.url));
  const dir = join(root, "todo");
  if (!existsSync(dir)) {
    console.error(`${dir} がありません。.code4security/ に写してから動かします / not found; copy this script into .code4security/ first`);
    return 1;
  }
  const errors = [];
  const todos = readdirSync(dir).filter((f) => f.endsWith(".md")).sort().map((f) => parse(readFileSync(join(dir, f), "utf8"), f, errors));
  if (errors.length) {
    console.error(`${errors.join("\n")}\n誤りが ${errors.length} 件あるので、index.html は作りませんでした / ${errors.length} error(s), index.html not written`);
    return 1;
  }
  const pad = (n) => String(n).padStart(2, "0"), d = new Date();
  const now = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const out = join(root, "index.html");
  writeFileSync(out, render(todos, now));
  const open = todos.filter(isOpen).length;
  console.log(`${out}: ToDo ${todos.length} 件、残り ${open} 件 / ${todos.length} to-dos, ${open} remaining`);
  return 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) process.exitCode = main();
