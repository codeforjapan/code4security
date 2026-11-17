# 出力の形

どちらのファイルも、点検したプロジェクトの `.code4security/` に置く。中身は未対策の穴の一覧なので、既定で `.gitignore` に入れる。

## `.code4security/project.yml`

```yaml
starter:
  source: Code for Security の Starter（21 項目、2026-11-17 時点）
  version: <このスキルを読んだ版（タグかコミット）>
checked_at: '2026-11-17'
agent: <使ったエージェントとモデル>
repo: <o>/<r>@<コミット>

modes:                         # 運用の形。1 つなら 1 行
  - id: local
    label: 自分の PC だけで使う
  - id: internet
    label: インターネットに公開する

conditions:                    # conditions.md の条件の id
  - id: actions
    value: true
    basis: inferred            # inferred（コードから推測し、オーナーが確認）| answered（オーナーの答え）
    evidence: .github/workflows/ci.yml
  - id: admin
    value: true
    basis: answered
    evidence: interview q3
  - id: pii
    value: true
    basis: answered
    evidence: interview q2

items:                         # Starter の項目。id は starter-items.md の ID
  - id: repo-protection
    status: partial            # done | partial | todo | na | accepted | unknown
    modes: [all]               # all か、modes の id
    threats: [repo-tamper]
    evidence: gh api repos/<o>/<r>/rules/branches/main → 削除の禁止だけ（2026-11-17）
    to_confirm: force push の禁止を足すか
  - id: admin-mfa
    status: unknown
    modes: [all]
    threats: [account-takeover]
    evidence: オーナーが「分からない」と回答（q9）
    to_confirm: ホスティングの管理者が二段階認証を使っているか、運営の担当者に確かめる

extra_measures:                # Starter の項目の外の対策
  - id: x-report-visibility
    title: 限定公開のレポートを、ログインした人だけが見られるようにする
    modes: [internet]
    threats: [report-exposure]
    status: unknown
    out_of_scope: false        # true: セキュリティの点検の範囲の外（AI の分析結果の正しさなど）

priorities:                    # フェーズ 3 の結果。上から順に
  - ref: repo-protection       # 項目の ID か extra_measures の id
    reason: 影響が大きく、設定 1 回で済む
    effort: small              # small | medium | large

interview:                     # 質問と答えは、そのままの文面で残す
  - id: q1
    question: このソフトウェアは、自分の PC だけで使う、組織の中で共有する、インターネットに公開する、のどれを想定しますか？
    answer: 複数の使い方を想定
    affected: [modes, threats.report-exposure]
```

状態と CyberRiskScape の `status` の対応（[ADR 0009](https://github.com/codeforjapan/code4security/blob/main/docs/adr/0009-cyberriskscape.md)）:

| project.yml | threat-model.md |
|---|---|
| `done` | `mitigated` |
| `partial`、または一部の運用の形だけ `done` | `partially_mitigated` |
| `accepted` | `risk_accepted` |
| `todo` | `unmitigated` |
| `na` | （脅威の表に載せない） |
| `unknown` | `unmitigated`（Open questions にも書く） |

## `.code4security/threat-model.md`

見出しは、CyberRiskScape が書き出す `THREAT_MODEL.md` に合わせる。脅威は平易な文で書き、STRIDE などの分類は使わない。

```markdown
# Threat model: <プロジェクト名>

## System context
何をするソフトウェアか。誰が使い、誰がデータを入れ、誰が結果を見るか。運用の形ごとに 1〜3 行。

## Assets
| 守るもの | 理由 | 運用の形 | 根拠 |
|---|---|---|---|

## Entry points & trust boundaries
データの入口と出口、外部サービスとの境目。ファイルの場所を添える。

## Threats
| ID | 脅威（平易な文） | 影響 | 運用の形 | 対応する Starter の項目 | status | 根拠 |
|---|---|---|---|---|---|---|
Starter の項目の外の脅威は、「対応する Starter の項目」を「なし（独自）」にする。

## Deprioritized
今回は優先しない脅威と、その理由。セキュリティの点検の範囲の外として残したものも、ここに書く。

## Open questions
未確認のこと。誰に何を確かめれば決まるか。

## Provenance
点検した日、リポジトリのコミット、使った Starter の版、エージェントとモデル、質問の数、合わせた THREAT_MODEL.md の版。

## Recommended mitigations
フェーズ 3 の優先順位の表（内容・項目 ID・守るもの・防ぐ脅威・運用の形・状態・理由・作業の量・まだ確かめること・満たす方法の例）。
```
