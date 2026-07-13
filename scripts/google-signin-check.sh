#!/usr/bin/env bash
# Print values to verify against Google Cloud Console → Credentials.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APK="$ROOT/android/app/build/outputs/apk/release/app-release.apk"
KEYSTORE="$ROOT/android/app/debug.keystore"

export JAVA_HOME="${JAVA_HOME:-/opt/homebrew/opt/openjdk@17}"
export PATH="$JAVA_HOME/bin:$PATH"

echo "=== Level Up Google Sign-In checklist ==="
echo ""
echo "1. Android package (must match GCP Android OAuth client):"
rg "applicationId" "$ROOT/android/app/build.gradle" | head -1
echo ""
echo "2. SHA-1 of APK signing key (must match GCP Android OAuth client):"
if [[ -f "$KEYSTORE" ]]; then
  keytool -list -v -keystore "$KEYSTORE" -alias androiddebugkey -storepass android -keypass android 2>/dev/null | grep "SHA1:"
else
  echo "   (debug.keystore not found)"
fi
echo ""
echo "3. Web client ID baked into release APK (must be Web type, same GCP project):"
if [[ -f "$APK" ]]; then
  strings "$APK" | grep -o '726911283566-[a-z0-9]*\.apps\.googleusercontent\.com' | sort -u | sed 's/^/   /'
  echo "   APK modified: $(stat -f '%Sm' -t '%Y-%m-%d %H:%M' "$APK")"
else
  echo "   (no release APK — run ./gradlew assembleRelease first)"
fi
echo ""
echo "4. In Google Cloud you need BOTH:"
echo "   • Web client  → goes in .env + Supabase (you have rfs6pav6...)"
echo "   • Android client → package com.levelupbeta.app + SHA-1 above"
echo "     (NOT the Web client ID — Android client has its own ID, not used in code)"
echo ""
echo "5. Common mistakes:"
echo "   • Android client missing or still on old package com.levelup.app"
echo "   • SHA-1 typo or wrong keystore"
echo "   • Web and Android clients in different GCP projects"
echo "   • Old APK installed — uninstall, rebuild, reinstall"
