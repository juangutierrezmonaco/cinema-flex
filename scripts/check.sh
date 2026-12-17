#!/usr/bin/env bash
# Every local check in one command, one line each. The checks run in parallel; a failing check
# prints only the end of its own output. CI runs the full suite; this is what runs while working.
#
#   scripts/check.sh          the checks below
#
# The rules tests run in the Firestore emulator, which needs Java 25.
set -uo pipefail

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"
  exit 0
fi

cd "$(dirname "$0")/.." || exit 1

logs=$(mktemp -d)
trap 'rm -rf "$logs"' EXIT

# Files changed against master, committed or not.
base=$(git merge-base master HEAD 2>/dev/null || echo master)
changed=$({
  git diff --name-only "$base"
  git ls-files --others --exclude-standard
} | sort -u)
export changed

# --- Per project: the stack's checks, as "name|command" (run with bash -c; $changed has the files).
stack=(
  "build|npm run -s build"
  "dependency-audit|npm audit"
  "rules|npm run -s test:rules"
)
# --- The same in every project (drop the ones the project did not take).
common=(
  "scripts|node --test 'scripts/*.test.mjs'"
  "markdown|npx -y markdownlint-cli2@0.24.0"
  "shellcheck|scripts/shellcheck.sh scripts/*.sh"
  # Commits not in master yet, plus uncommitted changes.
  "gitleaks|scripts/gitleaks.sh git --redact --no-banner --log-opts=$base..HEAD && git diff HEAD | scripts/gitleaks.sh stdin --redact --no-banner"
)
checks=("${stack[@]}" "${common[@]}")

for i in "${!checks[@]}"; do
  (
    start=$SECONDS
    if bash -c "${checks[$i]#*|}" >"$logs/$i.log" 2>&1; then echo ok >"$logs/$i.status"; else echo fail >"$logs/$i.status"; fi
    echo $((SECONDS - start)) >"$logs/$i.time"
  ) &
done
wait

failed=0
for i in "${!checks[@]}"; do
  name=${checks[$i]%%|*}
  if [[ "$(cat "$logs/$i.status")" == ok ]]; then
    echo "✅ $name ($(cat "$logs/$i.time")s)"
  else
    failed=$((failed + 1))
    echo "❌ $name ($(cat "$logs/$i.time")s)"
    grep -v '^\[INFO' "$logs/$i.log" | tail -n 25 | sed 's/^/   /'
  fi
done
((failed == 0)) || exit 1
