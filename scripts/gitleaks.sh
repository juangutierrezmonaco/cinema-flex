#!/usr/bin/env bash
# Run gitleaks, the MIT-licensed secret scanner, pinned and checksum-verified.
# The binary is downloaded once into .cache/gitleaks/ and reused; CI and local use the same one.
#
#   scripts/gitleaks.sh <gitleaks arguments>     e.g. scripts/gitleaks.sh git --log-opts=master..HEAD
set -euo pipefail

VERSION=8.30.1
SHA256=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb # linux x64, from the release checksums

cd "$(dirname "$0")/.." || exit 1
dir=.cache/gitleaks/$VERSION
bin=$dir/gitleaks
if [[ ! -x "$bin" ]]; then
  mkdir -p "$dir"
  tarball=$dir/gitleaks.tar.gz
  curl -fsSL -o "$tarball" "https://github.com/gitleaks/gitleaks/releases/download/v$VERSION/gitleaks_${VERSION}_linux_x64.tar.gz"
  echo "$SHA256  $tarball" | sha256sum --check --quiet - || {
    rm -f "$tarball"
    echo "❌ gitleaks download does not match its checksum" >&2
    exit 1
  }
  tar -xzf "$tarball" -C "$dir" gitleaks
  rm -f "$tarball"
fi
exec "$bin" "$@"
