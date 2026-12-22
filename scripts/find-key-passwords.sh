#!/usr/bin/env bash
# Opens the upload keystore with the saved password. Copes with extra spaces, quotes,
# or a label such as "Store password: ..." saved along with it. Never prints a password.
# Needs: KEYSTORE, STORE_PASSWORD, KEY_PASSWORD, KEY_ALIAS. Writes STORE_PW and KEY_PW to $1.
set -euo pipefail
out="$1"
fail() { echo "::error::$1"; exit 1; }

size=$(wc -c < "$KEYSTORE")
magic=$(head -c 4 "$KEYSTORE" | od -An -tx1 | tr -d ' \n')
case "$magic" in
  feedfeed|30*) ;;
  *) fail "KEY PROBLEM: ANDROID_KEYSTORE_BASE64 is not a keystore ($size bytes). Copy the key again." ;;
esac

candidates=()
add() {
  local v="$1" c
  v="${v#"${v%%[![:space:]]*}"}"; v="${v%"${v##*[![:space:]]}"}"
  for q in '"' "'" '`'; do if [[ ${#v} -gt 1 && "$v" == "$q"*"$q" ]]; then v="${v:1:${#v}-2}"; fi; done
  [[ ${#v} -ge 6 ]] || return 0
  [[ "$v" != *$'\n'* && "$v" != *$'\r'* ]] || return 0   # lines are added one by one, so nothing leaks past the mask
  for c in "${candidates[@]:-}"; do [[ "$c" == "$v" ]] && return 0; done
  echo "::add-mask::$v"
  candidates+=("$v")
}
for secret in "$STORE_PASSWORD" "$KEY_PASSWORD"; do
  add "$secret"
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line//$'\r'/}"; line="${line//$'\xef\xbb\xbf'/}"
    add "$line"
    [[ "$line" == *=* ]] && add "${line#*=}"
    [[ "$line" == *:* ]] && add "${line#*:}"
    [[ "$line" == *\|* ]] && while IFS= read -r cell; do add "$cell"; done < <(tr '|' '\n' <<< "$line")
  done <<< "$secret"
done

store=""; reason=""
for c in "${candidates[@]:-}"; do
  if msg=$(PW="$c" keytool -list -keystore "$KEYSTORE" -storepass:env PW 2>&1); then store="$c"; break; fi
  reason="$msg"
done
if [[ -z "$store" ]]; then
  grep -qiE 'password was incorrect|tampered' <<< "$reason" && fail "PASSWORD PROBLEM: the key file is fine ($size bytes), but ANDROID_KEYSTORE_PASSWORD does not open it."
  fail "KEY PROBLEM: the key file is damaged or incomplete ($size bytes). Copy the key again."
fi
PW="$store" keytool -list -keystore "$KEYSTORE" -storepass:env PW -alias "$KEY_ALIAS" > /dev/null 2>&1 || fail "ALIAS PROBLEM: the key file opens, but has no key called $KEY_ALIAS."

for c in "$store" "${candidates[@]}"; do
  t=$(mktemp -u)
  if PW="$store" KP="$c" keytool -importkeystore -noprompt -srckeystore "$KEYSTORE" -srcstorepass:env PW -srcalias "$KEY_ALIAS" -srckeypass:env KP -destkeystore "$t" -deststoretype PKCS12 -deststorepass:env PW -destkeypass:env PW > /dev/null 2>&1; then
    rm -f "$t"
    { printf 'STORE_PW=%q\n' "$store"; printf 'KEY_PW=%q\n' "$c"; } > "$out"
    echo "Upload key opened."
    exit 0
  fi
  rm -f "$t"
done
fail "KEY PASSWORD PROBLEM: the key has its own password. Save it as ANDROID_KEY_PASSWORD."
