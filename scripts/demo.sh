#!/usr/bin/env bash
# Publishes or removes the demo conferences (site/demo/) at their own CloudFront addresses,
# separate from the real site. Uses your local AWS credentials, e.g. AWS_PROFILE=esotericon.
#
#   npm run demo:deploy    build both demos, create or update the demo stack, upload, print the links
#   npm run demo:destroy   delete the demo stack, its buckets and their contents
set -euo pipefail
cd "$(dirname "$0")/.."

cdk() { npm run --silent cdk -w @esotericon/infra -- "$@" -c demo=true; }

case "${1:-}" in
  deploy)
    # Deploy the stack first: the demos are built with each other's addresses, for the
    # switcher in the demo banner.
    cdk deploy EsotericonDemo --require-approval never --outputs-file demo-outputs.json
    outputs=infra/demo-outputs.json
    ESOTERICON_DEMO_URL_2026=$(jq -r '.EsotericonDemo.Url2026' "$outputs") \
      ESOTERICON_DEMO_URL_2028=$(jq -r '.EsotericonDemo.Url2028' "$outputs") \
      npm run --silent build:demo -w @esotericon/site
    for year in 2026 2028; do
      bucket=$(jq -r ".EsotericonDemo.BucketName$year" "$outputs")
      distribution=$(jq -r ".EsotericonDemo.DistributionId$year" "$outputs")
      aws s3 sync "site/dist-demo-$year" "s3://$bucket" --delete --only-show-errors
      aws cloudfront create-invalidation --distribution-id "$distribution" --paths '/*' \
        --query 'Invalidation.Id' --output text >/dev/null
    done
    echo
    echo "Demo sites (new CloudFront addresses can take a few minutes to start working):"
    for year in 2026 2028; do
      echo "  Esotericon $year: $(jq -r ".EsotericonDemo.Url$year" "$outputs")"
    done
    ;;
  destroy)
    cdk destroy EsotericonDemo --force
    ;;
  *)
    echo "Usage: scripts/demo.sh deploy|destroy" >&2
    exit 1
    ;;
esac
