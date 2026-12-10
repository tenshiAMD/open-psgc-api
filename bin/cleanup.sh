#!/usr/bin/env bash
set -euo pipefail

TARGETS=(
  barangays
  cities
  cities_municipalities
  districts
  island_groups
  municipalities
  provinces
  regions
  sub_municipalities
)

for item in "${TARGETS[@]}"; do
  rm -rf "public/${item}" "public/${item}.json"
done
