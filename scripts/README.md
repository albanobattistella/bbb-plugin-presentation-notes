# Development deployment scripts

## `copy-plugin-to-container.sh`

Copies an already-built `dist/` directory into a running local BigBlueButton
container. Build first, then pass the container name or configure it in the
root `.env` file:

```bash
cp .env.template .env
npm run build-bundle
npm run publish-plugin:dev
```

The destination is
`/var/www/bigbluebutton-default/assets/plugins/bbb-plugin-presentation-notes/`.
The files from `dist/` are placed directly in that directory, without an
additional `dist/` level.

## `deploy-remote.sh`

Performs a clean dependency install and production build, then copies the
artifacts to a remote BigBlueButton server over SSH:

```bash
cp scripts/.env.template scripts/.env
./scripts/deploy-remote.sh
```

Set these values in `scripts/.env`:

| Variable | Description |
| --- | --- |
| `DESTINATION_SERVER` | Hostname or IP address of the BBB server |
| `SSH_USERNAME` | SSH user on the server |

The script prints the `pluginManifests` value after deployment. It does not
edit the server configuration or restart `bbb-web`.
