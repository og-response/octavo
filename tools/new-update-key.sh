#!/usr/bin/env bash
# Makes the key that signs releases. The private half goes into the
# UPDATE_SIGNING_KEY secret of the repository and into the file you name; the
# public half goes into update/trust.blood, which is then committed.
#
#   tools/new-update-key.sh ~/octavo-update-key.pem
#
# Keep the file somewhere safe, such as a password manager: without the key no
# installed copy accepts another release.
#
# With --replace it makes a new key for a project that has one, and leaves the
# secret alone: the next release is still signed with the old key, and carries
# the new one. Put the new key in the secret after that release is out.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
repo="og-response/octavo"
replace=
if [ "${1:-}" = --replace ]; then replace=1; shift; fi
key="${1:?Name a file outside the repository for the private key}"

case "$(cd "$(dirname "$key")" && pwd -P)/" in
  "$(cd "$root" && pwd -P)"/*) echo "Keep the private key outside the repository." >&2; exit 1 ;;
esac
[ ! -e "$key" ] || { echo "$key is there already. Nothing was changed." >&2; exit 1; }
if [ -z "$replace" ] && grep -q '^pub const RELEASE_KEY: str = "[0-9a-f]' "$root/update/trust.blood"; then
  echo "There is a release key already. Installed copies refuse other ones; see --replace." >&2
  exit 1
fi

(umask 077 && openssl genpkey -algorithm ed25519 -out "$key")
[ -n "$replace" ] || gh secret set UPDATE_SIGNING_KEY --repo "$repo" < "$key"
public="$(openssl pkey -in "$key" -pubout -outform DER | tail -c 32 | od -An -v -tx1 | tr -d ' \n')"
sed -i.bak "s/^pub const RELEASE_KEY: str = \".*\"/pub const RELEASE_KEY: str = \"$public\"/" "$root/update/trust.blood"
rm "$root/update/trust.blood.bak"
echo "Done. Commit update/trust.blood."
