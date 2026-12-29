#!/usr/bin/env bash
#
# 推送前门禁：类型检查 + 全量测试。
# 为什么放 pre-push 而不是 pre-commit：tsc 和 vitest 比较慢，不适合每次提交都跑。
# 想临时绕过：git push --no-verify（CI 仍会跑 typecheck / test）。
set -euo pipefail

root=$(git rev-parse --show-toplevel)
cd "$root"

echo "[pre-push] pnpm typecheck"
pnpm typecheck

echo "[pre-push] pnpm test"
pnpm test

exit 0