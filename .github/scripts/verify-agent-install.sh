#!/usr/bin/env bash
# 利用者と同じコマンドでスキルを入れ、入った版が、配っているはずの版と同じかを確かめる
#   verify-agent-install.sh <gh|npx|claude|codex|copilot> <版。例: 0.3.0>
# 自分の設定を変えないよう、HOME を一時フォルダに替えて動かす
set -euo pipefail
how=$1 want=$2 repo=${REPO:-codeforjapan/code4security} plugin=code4security@code4security
HOME=$(mktemp -d); export HOME; cd "$HOME"
unset CLAUDE_CONFIG_DIR CODEX_HOME COPILOT_HOME
export npm_config_update_notifier=false
case $how in
  gh) gh skill install "$repo" security-checkup --agent claude-code --scope user ;;
  npx) npx -y skills add "$repo#release" --skill security-checkup --agent claude-code --global --yes ;;
  claude) c="npx -y @anthropic-ai/claude-code"; $c plugin marketplace add "$repo"; $c plugin install $plugin ;;
  codex) mkdir .codex; c="npx -y @openai/codex"; $c plugin marketplace add "$repo"; $c plugin add $plugin ;;
  copilot) c="npx -y @github/copilot"; $c plugin marketplace add "$repo"; $c plugin install $plugin ;;
  *) echo "知らない入れ方です: $how" >&2; exit 2 ;;
esac </dev/null
# marketplace の控え（まだ入れていない写し）は見ない
file=$(find . -path '*/security-checkup/SKILL.md' -not -path '*/marketplaces/*' -not -path './.npm/*' -not -path './.cache/*' | head -n 1)
[ -n "$file" ] || { echo "::error::$how: スキルが入りませんでした"; exit 1; }
got=$(sed -n '2,/^---$/s/^ *version: *"\{0,1\}\([0-9.]*\)"\{0,1\} *$/\1/p' "$file")
[ "$got" = "$want" ] || { echo "::error::$how: v$want を配っているはずが、「${got:-版なし}」が入りました"; exit 1; }
echo "$how: v$got が入りました"
