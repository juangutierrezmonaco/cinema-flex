#!/usr/bin/env bash
# Ship the current branch with short output, in two steps; the owner says yes before the merge:
#
#   scripts/ship-pr.sh "type(scope): summary" body.md   push, open the PR as a draft, stop
#   scripts/ship-pr.sh --merge                          push, mark it ready, wait for checks, merge,
#                                                       pull master, wait for its CI
#
# A draft runs no required checks, so they bill Actions minutes once, when the owner says to merge;
# a web preview, if the project has one, runs only with the `preview` label. It stops on the first
# problem, and then nothing is merged. The PR gets the labels of the issue that its body closes
# ("Closes #n"), and that issue moves in the Project: In review with the draft, Merged with the
# merge (scripts/project.sh). A PR that touches none of APP_PATHS (docs, process, scripts) sends it
# straight to Done instead: nothing waits for a release. A Project that cannot be updated only warns.
set -euo pipefail

# --- Per project -------------------------------------------------------------------------------
# What reaches users only with a release (code, assets, its config and dependencies, the database),
# as an extended regex over the PR's file paths. A PR that touches none of them goes to Done on merge.
# Vercel deploys every merge to master, so these reach users on merge.
APP_PATHS='^(src|public|api)/|^(index\.html|package(-lock)?\.json|vite\.config\.js|tailwind\.config\.cjs|postcss\.config\.cjs|vercel\.json|firestore\.rules|firebase\.json|\.nvmrc|\.npmrc)$'
# The workflow that runs on master after the merge, and is waited for.
CI_WORKFLOW=ci
# A workflow that publishes something on merge (docs, a wiki, staging), waited for before Done; or empty.
PUBLISH_WORKFLOW=
# -----------------------------------------------------------------------------------------------

usage='usage: scripts/ship-pr.sh "type(scope): summary" body.md | scripts/ship-pr.sh --merge | scripts/ship-pr.sh --help'
if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"
  exit 0
fi

cd "$(dirname "$0")/.."
ok() { echo "✅ $*"; }
warn() { echo "⚠️  $*"; }
# Moves an issue in the Project; a failure there never stops shipping.
move() {
  # Without a Project (no scripts/project.sh) there is nothing to move.
  [[ -x scripts/project.sh ]] || return 0
  local line
  if line=$(scripts/project.sh status "$1" "$2" 2>&1); then echo "$line"; else warn "Project: ${line#❌ }"; fi
}
fail() {
  echo "❌ $*" >&2
  exit 1
}

# Wait until every check of the PR's last commit has finished, reading them as JSON in our own loop
# instead of gh's --watch, so a pending check, an empty read or a new commit is never taken for a
# failure. Only a real fail or cancel stops it as "did not pass". A skipped check is one left
# from the draft: it counts as pending until the run started by marking the PR ready replaces it.
# The preview's is the exception: without the `preview` label it stays skipped.
wait_for_checks() {
  local url=$1 head=$2 current summary failed cancelled pending total cancelled_polls=0
  for _ in $(seq 1 240); do # up to 20 minutes
    current=$(gh pr view "$url" --json headRefOid -q .headRefOid 2>/dev/null || true)
    [[ -z "$current" || "$current" == "$head" ]] ||
      fail "the PR got a new commit (${current:0:7}) while waiting: run scripts/ship-pr.sh again"
    summary=$(gh pr checks "$url" --json name,bucket,workflow -q '[
      (map(select(.bucket == "fail") | .name) | join(", ")),
      (map(select(.bucket == "cancel") | .name) | join(", ")),
      (map(select(.bucket == "pending" or (.bucket == "skipping" and .workflow != "preview"))) | length),
      length
    ] | map(tostring) | join("|")' 2>/dev/null || true)
    # "|" and not a tab: read would swallow an empty first field (no failed checks) with tabs.
    IFS='|' read -r failed cancelled pending total <<<"$summary"
    if [[ -n "${total:-}" && "$total" -gt 0 ]]; then
      [[ -z "$failed" ]] || fail "a check did not pass ($failed): not merging"
      # A run cancelled by a newer run of the same workflow reads "cancel" until the new one shows
      # up: give it a minute before calling it a failure.
      if [[ -n "$cancelled" ]]; then
        cancelled_polls=$((cancelled_polls + 1))
        ((cancelled_polls < 12)) || fail "a check was cancelled ($cancelled): not merging"
      elif [[ "$pending" == 0 ]]; then
        ok "$total checks green"
        return 0
      fi
    fi
    sleep 5
  done
  fail "checks still pending after 20 minutes: not merging"
}

branch=$(git rev-parse --abbrev-ref HEAD)
[[ "$branch" != master ]] || fail "on master: a PR comes from a branch"
[[ -z "$(git status --porcelain)" ]] || fail "uncommitted changes"

merge=false
if [[ "${1:-}" == "--merge" ]]; then
  merge=true
  url=$(gh pr view --json url -q .url 2>/dev/null) || fail "this branch has no PR"
  # Commits made after opening the PR go too, and their checks are waited for.
  git push -q origin "$branch" >/dev/null 2>&1 || fail "push failed"
  # Marking it ready starts the required checks.
  draft=$(gh pr view "$url" --json isDraft -q .isDraft 2>/dev/null) ||
    fail "could not read whether the PR is a draft"
  if [[ "$draft" == true ]]; then
    gh pr ready "$url" >/dev/null 2>&1 || fail "could not mark the PR ready"
    ok "marked ready: the checks start now"
  fi
else
  title=${1:-}
  body=${2:-}
  [[ -n "$title" && -r "$body" ]] || fail "$usage"
  git push -q -u origin "$branch" >/dev/null 2>&1 || fail "push failed"
  # The PR opens as a draft with the labels of the issue it closes. GitHub still sends one "labeled"
  # event per label; on a draft each docs run is skipped and bills nothing.
  issue=$(grep -oiE '(closes|fixes|resolves) #[0-9]+' "$body" | head -n 1 | grep -oE '[0-9]+' || true)
  labels=""
  [[ -z "$issue" ]] ||
    labels=$(gh issue view "$issue" --json labels -q '[.labels[].name] | join(",")' 2>/dev/null || true)
  label_args=()
  [[ -z "$labels" ]] || label_args=(--label "$labels")
  if url=$(gh pr create --draft --title "$title" --body-file "$body" "${label_args[@]}" 2>/dev/null); then
    [[ -z "$labels" ]] || ok "labels from #$issue: $labels"
  else
    url=$(gh pr view --json url -q .url 2>/dev/null) ||
      fail "could not open the PR (is gh logged in?)"
  fi
fi
ok "PR $url"
if ! $merge; then
  # Every issue the PR closes, as GitHub reads them from the body (one PR may close several).
  for n in $(gh pr view "$url" --json closingIssuesReferences -q '.closingIssuesReferences[].number' 2>/dev/null || true); do
    move "$n" "In review"
  done
  ok "draft: the checks run at the merge, after the owner's yes (scripts/ship-pr.sh --merge)"
  exit 0
fi

# Every check the ruleset requires on master must appear for the last commit, finish and pass. Checks
# show up at different times (docs before ci), so the script waits for each required name, not for
# "some checks". gh exits with an error while checks are missing or pending, so nothing here may stop
# the script by itself (set -e): it says why it stops.
head=$(git rev-parse HEAD)
required=$(gh api 'repos/{owner}/{repo}/rules/branches/master' \
  -q '.[] | select(.type == "required_status_checks") | .parameters.required_status_checks[].context' 2>/dev/null || true)
[[ -n "$required" ]] || fail "could not read the required checks of master's ruleset"
missing="$required"
for _ in $(seq 1 60); do
  if [[ "$(gh pr view "$url" --json headRefOid -q .headRefOid 2>/dev/null || true)" == "$head" ]]; then
    names=$(gh pr checks "$url" --json name -q '.[].name' 2>/dev/null || true)
    missing=$(grep -vxF -f <(printf '%s\n' "$names") <<<"$required" || true)
    [[ -z "$missing" ]] && break
  fi
  sleep 5
done
[[ -z "$missing" ]] ||
  fail "required checks never started: $(tr '\n' ' ' <<<"$missing")
   relaunch with: gh workflow run $CI_WORKFLOW --ref $branch"
wait_for_checks "$url" "$head"

closes=$(gh pr view "$url" --json closingIssuesReferences -q '.closingIssuesReferences[].number' 2>/dev/null || true)
# What reaches users only with a release: the app (code, assets, its config and dependencies) and the
# database. If the PR's file list cannot be read, it counts as touching them (Merged, the safe side).
# Done comes at the very end, after master's CI (and PUBLISH_WORKFLOW): the Project's own workflow sets Merged when the
# issue closes, and moving it earlier could lose that race.
after_merge=Merged
if files=$(gh pr diff "$url" --name-only 2>/dev/null) && [[ -n "$files" ]] &&
  ! grep -qE "$APP_PATHS" <<<"$files"; then
  after_merge=Done
fi
gh pr merge "$url" --merge --delete-branch >/dev/null 2>&1 || fail "GitHub did not let me merge $url"
for n in $closes; do move "$n" Merged; done
git checkout -q master
git pull -q --ff-only
sha=$(git rev-parse HEAD)
run=""
for _ in $(seq 1 12); do
  run=$(gh run list --branch master --commit "$sha" --workflow "$CI_WORKFLOW" --limit 1 --json databaseId -q '.[0].databaseId // empty' 2>/dev/null || true)
  [[ -n "$run" ]] && break
  sleep 5
done
[[ -n "$run" ]] || fail "merged, but no CI run found on master for ${sha:0:7}"
gh run watch "$run" --interval 5 --exit-status >/dev/null 2>&1 || fail "merged, but master's CI failed for ${sha:0:7}"
ok "merged; master at ${sha:0:7} with CI green"
# Done means published: when something publishes on merge, wait for that run of the same commit
# too; if it fails or never shows up, the issue stays in Merged.
# Without a Project there is nothing to move, so nothing to wait for.
[[ -x scripts/project.sh ]] || after_merge=Merged
# Only what the PR closes moves: a PR that just mentions an issue ("Refs #n") leaves it where it is,
# and saying "Done" then would read as if it had moved (#67).
if [[ -z "$closes" && -x scripts/project.sh ]]; then
  ok "no issue closed (no Closes #n): the Project is unchanged"
  exit 0
fi
if [[ "$after_merge" == Done && -n "$PUBLISH_WORKFLOW" ]]; then
  run=""
  for _ in $(seq 1 12); do
    run=$(gh run list --branch master --commit "$sha" --workflow "$PUBLISH_WORKFLOW" --limit 1 --json databaseId -q '.[0].databaseId // empty' 2>/dev/null || true)
    [[ -n "$run" ]] && break
    sleep 5
  done
  if [[ -z "$run" ]] || ! gh run watch "$run" --interval 5 --exit-status >/dev/null 2>&1; then
    warn "$PUBLISH_WORKFLOW did not publish ${sha:0:7}: the issue stays in Merged (gh run list --workflow $PUBLISH_WORKFLOW)"
    exit 0
  fi
fi
if [[ "$after_merge" == Done ]]; then
  for n in $closes; do move "$n" Done; done
  ok "nothing here waits for a release (none of APP_PATHS changed): #${closes//$'\n'/, #} Done"
fi
