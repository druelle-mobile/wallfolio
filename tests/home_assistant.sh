#!/bin/bash
# Runs home_assistant.py on a new Home Assistant in Docker, then removes it.
# Usage: home_assistant.sh VERSION      for example 2026.12.4, or beta
set -euo pipefail
cd "$(dirname "$0")/.."

version=$1
name=wallfolio-test
image=ghcr.io/home-assistant/home-assistant:$version
config=$(mktemp -d)
clean() { docker rm -fv $name > /dev/null 2>&1 || true; rm -rf "$config"; }
trap clean EXIT

mkdir "$config/www"
cp dist/wallfolio.js "$config/www/"
printf '%s:\n' frontend config history demo > "$config/configuration.yaml"
docker pull --quiet "$image"
docker create --name $name --network host "$image" > /dev/null
docker cp --quiet "$config/." "$name:/config/"
docker start $name > /dev/null
HA_CONTAINER=$name python3 tests/home_assistant.py || { docker logs --tail 40 $name; exit 1; }
