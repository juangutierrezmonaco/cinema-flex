#!/usr/bin/env bash
# Run ShellCheck pinned and checksum-verified, the same version locally and in CI (#14).
# npx shellcheck downloaded the newest binary through GitHub's API: it hit the API's rate limit
# (403), and 0.12.0 arrived unannounced with a new warning that failed a PR on an untouched line.
# The binary is downloaded once into .cache/shellcheck/ and reused; a new version is a change here.
#
#   scripts/shellcheck.sh <files>     e.g. scripts/shellcheck.sh scripts/*.sh
set -euo pipefail

VERSION=0.12.0
# linux x86_64. The release publishes no checksums: this is the sha256 of the tarball downloaded
# on 2026-12-13, so a changed file is caught.
SHA256=28827970d4166f58329182a0593f506ea54b40e34f18414ff43392baff9dc754

root="$(cd "$(dirname "$0")/.." && pwd)"
dir=$root/.cache/shellcheck/$VERSION
bin=$dir/shellcheck
if [[ ! -x "$bin" ]]; then
  mkdir -p "$dir"
  tarball=$dir/shellcheck.tar.xz
  curl -fsSL -o "$tarball" "https://github.com/koalaman/shellcheck/releases/download/v$VERSION/shellcheck-v$VERSION.linux.x86_64.tar.xz"
  echo "$SHA256  $tarball" | sha256sum --check --quiet - || {
    rm -f "$tarball"
    echo "❌ shellcheck download does not match its checksum" >&2
    exit 1
  }
  tar -xJf "$tarball" -C "$dir" --strip-components=1 "shellcheck-v$VERSION/shellcheck"
  rm -f "$tarball"
fi
exec "$bin" "$@"
