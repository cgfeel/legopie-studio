#!/usr/bin/env bash
#
# 提交前门禁：检查本次暂存文件。
#   1. prettier --check（所有暂存文件，与 CI 的 prettier --check . 对齐）
#   2. eslint（按包运行，flat config 以当前目录为基准解析）
# 类型检查/测试放到 pre-push。想临时绕过：git commit --no-verify（CI 仍会全量检查）。
set -euo pipefail

root=$(git rev-parse --show-toplevel)
cd "$root"

files=()
while IFS= read -r -d '' file; do
  files+=("$file")
done < <(git diff --cached --name-only --diff-filter=ACMR -z)

if [ ${#files[@]} -eq 0 ]; then
  exit 0
fi

echo "[pre-commit] prettier --check（${#files[@]} 个暂存文件）"
pnpm exec prettier --check --ignore-unknown -- "${files[@]}"

code_files=()
for file in "${files[@]}"; do
  case "$file" in
    *.ts|*.tsx|*.mts|*.cts|*.js|*.jsx|*.mjs|*.cjs) code_files+=("$file") ;;
  esac
done

if [ ${#code_files[@]} -eq 0 ]; then
  exit 0
fi

run_eslint() {
  local pkg_dir=$1
  shift

  local rel=()
  local file
  for file in "$@"; do
    rel+=("${file#"$pkg_dir/"}")
  done

  echo "[pre-commit] eslint（${pkg_dir}，${#rel[@]} 个文件）"
  (cd "$pkg_dir" && pnpm exec eslint -- "${rel[@]}")
}

for pkg_dir in apps/site packages/core packages/providers packages/ui; do
  pkg_files=()
  for file in "${code_files[@]}"; do
    case "$file" in
      "$pkg_dir"/*) pkg_files+=("$file") ;;
    esac
  done

  if [ ${#pkg_files[@]} -gt 0 ]; then
    run_eslint "$pkg_dir" "${pkg_files[@]}"
  fi
done

exit 0
