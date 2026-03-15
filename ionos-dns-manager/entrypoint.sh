#!/bin/sh
set -e

# Fix /data ownership if the volume was created by root (e.g. pre-existing named volumes).
# This runs as root before dropping privileges — chown is idempotent and fast on empty dirs.
chown -R app:app /data

# Drop to unprivileged app user for all subsequent execution
exec su-exec app "$@"
