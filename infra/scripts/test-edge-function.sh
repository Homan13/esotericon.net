#!/usr/bin/env bash
# Runs edge/viewer-request.cjs in CloudFront's real JavaScript runtime, which supports only
# a subset of the language (no for...of, for example). Node's unit tests can't catch that.
#
# Creates a temporary, unattached function, sends sample requests through it, checks the
# results, then deletes it. Needs AWS credentials: AWS_PROFILE=esotericon npm run test:edge
set -euo pipefail

cd "$(dirname "$0")/.."
name="esotericon-edge-check-$$"
work=$(mktemp -d)
etag=""

cleanup() {
  [ -n "$etag" ] && aws cloudfront delete-function --name "$name" --if-match "$etag" >/dev/null
  rm -rf "$work"
}
trap cleanup EXIT

etag=$(aws cloudfront create-function --name "$name" \
  --function-config Comment="temporary check from test-edge-function.sh",Runtime=cloudfront-js-2.0 \
  --function-code fileb://edge/viewer-request.cjs --query ETag --output text)

failed=0
check() {
  local uri=$1 querystring=$2 expect=$3
  printf '{"version":"1.0","context":{"eventType":"viewer-request"},"viewer":{"ip":"198.51.100.1"},"request":{"method":"GET","uri":"%s","querystring":%s,"headers":{},"cookies":{}}}' \
    "$uri" "$querystring" >"$work/event.json"
  local result
  result=$(aws cloudfront test-function --name "$name" --if-match "$etag" --stage DEVELOPMENT \
    --event-object "fileb://$work/event.json" \
    --query 'TestResult.[FunctionErrorMessage,FunctionOutput]' --output text)
  if [[ "$result" == *"$expect"* ]]; then
    echo "ok    $uri"
  else
    echo "FAIL  $uri"
    echo "      expected output containing: $expect"
    echo "      got: $result"
    failed=1
  fi
}

check "/" '{}' '"uri":"/index.html"'
check "/about/" '{}' '"uri":"/about/index.html"'
check "/og.png" '{}' '"uri":"/og.png"'
# One key only: the runtime doesn't promise the order of different query keys.
check "/about" '{"t":{"value":"x","multiValue":[{"value":"x"},{"value":"y"}]}}' \
  '"location":{"value":"/about/?t=x&t=y"}'

exit $failed
