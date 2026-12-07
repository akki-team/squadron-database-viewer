#!/bin/sh
# Dev only: the registry builds bin/sq-db-<platform> for every system.
set -e
cd "$(dirname "$0")"
case "$(uname -s)" in Linux) os=linux ;; Darwin) os=macos ;; *) echo "Système non géré : $(uname -s)" >&2; exit 1 ;; esac
case "$(uname -m)" in x86_64|amd64) arch=x64 ;; aarch64|arm64) arch=arm64 ;; *) arch=$(uname -m) ;; esac
cargo build --release --locked --manifest-path engine/Cargo.toml
mkdir -p bin
rm -f "bin/sq-db-$os-$arch"
cp engine/target/release/sq-db "bin/sq-db-$os-$arch"
echo "bin/sq-db-$os-$arch"
