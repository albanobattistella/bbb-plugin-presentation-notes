# Presentation Notes Plugin

> **NOTICE — Private & Proprietary.** This repository contains a private,
> proprietary BigBlueButton plugin owned by BigBlueButton Inc. It is **not**
> open source and is **not** for public distribution. Do not add a `LICENSE`
> file, do not publish to public registries, and do not link to public-facing
> community resources from this repo.

## Description

Displays the current slide's speaker notes in a private side panel for the
presenter and moderators. Presenters can move the meeting presentation to the
previous or next slide from the panel; other moderators receive read-only
notes and slide position.

## Building the Plugin

To build the plugin for production use, follow these steps:

```bash
cd $HOME/src/<this-plugin>
npm ci
npm run build-bundle
```

The above command will generate the `dist` folder, containing the bundled
JavaScript file. This file can be hosted on an internal HTTPS server along
with its `manifest.json`.

## Deploying for development

To publish a local build into a running BigBlueButton container, copy the
root environment template, set the container name, build, and publish:

```bash
cp .env.template .env
npm run build-bundle
npm run publish-plugin:dev
```

The container name can also be passed directly:

```bash
npm run publish-plugin:dev -- bbb-local-container
```

The manifest is then available at
`https://<bbb-host>/plugins/bbb-plugin-presentation-notes/manifest.json`.

For a remote development server, copy `scripts/.env.template` to
`scripts/.env`, fill in the SSH destination, and run:

```bash
./scripts/deploy-remote.sh
```

See [`scripts/README.md`](./scripts/README.md) for details.

## Testing

The Playwright test runs against a live BigBlueButton server with this plugin
installed. Set the server URL and shared secret before running it:

```bash
BBB_URL=https://bbb.example.com \
BBB_SECRET=<shared-secret> \
npm test
```

The test creates and ends its own meeting. `BBB_URL` may be the server root or
the BigBlueButton API root ending in `/bigbluebutton/`.

If you install the plugin separately from the manifest, remember to change the
`javascriptEntrypointUrl` in `manifest.json` to the correct endpoint.

To use the plugin in BigBlueButton, pass this parameter in the `create` call:

```
pluginManifests=[{"url":"<your-domain>/path/to/manifest.json"}]
```

You can also add the equivalent configuration in the `.properties` file from
`bbb-web` at `/usr/share/bbb-web/WEB-INF/classes/bigbluebutton.properties`.

## Development mode

For running this plugin from source, refer to the public
[bigbluebutton-html-plugin-sdk](https://github.com/bigbluebutton/bigbluebutton-html-plugin-sdk)
documentation, section _Running the Plugin from Source_. (The SDK itself is
public; this plugin is not.)

## Ownership & Internal Contact

- **Owner team:** _<replace with internal team name>_
- **Slack / internal channel:** _<replace with internal channel>_
- **Issue tracker:** _<replace with internal tracker, e.g. Jira project link>_

## Working in this repository

This repo carries a [`CLAUDE.md`](./CLAUDE.md) that defines hard rules for
private-template hygiene (no `LICENSE`, proprietary `debian/copyright`,
no public-community files, etc.). A CI workflow,
[`private-template-guard`](./.github/workflows/private-template-guard.yml),
enforces those rules on every push and pull request. If the guard fails,
fix the violation — do not edit the workflow to bypass it.
