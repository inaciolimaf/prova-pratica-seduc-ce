#!/bin/sh
# Migrate before serving, when asked: on a PaaS with automatic deploys nobody runs `alembic` by hand.
set -e

if [ "${MIGRATE_ON_START:-false}" = "true" ]; then
	echo "entrypoint: alembic upgrade head"
	alembic upgrade head
fi

exec "$@"
