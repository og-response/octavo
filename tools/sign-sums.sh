#!/usr/bin/env bash
# Signs the list of sums of a release and writes <list>.sig beside it. An
# installed Octavo puts a release in place only with that signature. The
# private key comes in UPDATE_SIGNING_KEY.
#
#   tools/sign-sums.sh dist/SHA256SUMS.txt
set -euo pipefail

list="${1:?Name the list of sums}"
root="$(cd "$(dirname "$0")/.." && pwd)"
fail() { echo "::error::$1" >&2; exit 1; }
key_of() { sed -n 's/^pub const RELEASE_KEY: str = "\([0-9a-f]\{64\}\)".*$/\1/p'; }

[ -n "${UPDATE_SIGNING_KEY:-}" ] || fail "UPDATE_SIGNING_KEY is not set: installed copies would refuse this release"
expected="$(key_of < "$root/update/trust.blood")"
[ -n "$expected" ] || fail "update/trust.blood has no key: run tools/new-update-key.sh first"
# Installed copies carry the key of the last release, which differs from the one
# here while the key is being replaced.
last="$(gh release view --json tagName --jq .tagName 2>/dev/null || true)"
if [ -n "$last" ]; then
  git -C "$root" fetch --quiet --depth 1 origin "refs/tags/$last"
  old="$(git -C "$root" show FETCH_HEAD:update/trust.blood 2>/dev/null | key_of || true)"
  [ -z "$old" ] || expected="$old"
fi

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
(umask 077 && printf '%s\n' "$UPDATE_SIGNING_KEY" > "$work/key.pem")
public="$(openssl pkey -in "$work/key.pem" -pubout -outform DER | tail -c 32 | od -An -v -tx1 | tr -d ' \n')"
[ "$public" = "$expected" ] || fail "UPDATE_SIGNING_KEY is not the key that installed copies trust"
openssl pkeyutl -sign -rawin -inkey "$work/key.pem" -in "$list" -out "$work/signature"
base64 < "$work/signature" | tr -d '\n' > "$list.sig"
