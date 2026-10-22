#!/bin/bash

# Builds the plugin and deploys it to a remote BBB server over SSH.

set -e

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
PLUGIN_ROOT=$(cd "$SCRIPT_DIR/.." && pwd)
cd "$PLUGIN_ROOT"

if [ -f "$SCRIPT_DIR/.env" ]; then
  set -o allexport
  # shellcheck source=/dev/null
  source "$SCRIPT_DIR/.env"
  set +o allexport
fi

if [ -z "$DESTINATION_SERVER" ] || [ -z "$SSH_USERNAME" ]; then
  echo "DESTINATION_SERVER and SSH_USERNAME must be set in scripts/.env."
  exit 1
fi

PLUGIN_NAME=$(node -pe "require('./package.json').name")
PLUGIN_PATH="/var/www/bigbluebutton-default/assets/plugins/$PLUGIN_NAME"

rm -rf dist node_modules
npm ci
npm run build-bundle

# The resolved local path is intentionally expanded before the SSH call.
# shellcheck disable=SC2029
ssh "$SSH_USERNAME@$DESTINATION_SERVER" "rm -rf '$PLUGIN_PATH'"
# shellcheck disable=SC2029
ssh "$SSH_USERNAME@$DESTINATION_SERVER" "mkdir -p '$PLUGIN_PATH'"
scp -r dist/. "$SSH_USERNAME@$DESTINATION_SERVER:$PLUGIN_PATH"

echo "Make sure to add the plugin to /etc/bigbluebutton/bbb-web.properties (or API Mate)."
echo "pluginManifests=[{\"url\":\"https://$DESTINATION_SERVER/plugins/$PLUGIN_NAME/manifest.json\"}]"
