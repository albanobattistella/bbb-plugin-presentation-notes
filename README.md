# Presentation Notes Plugin

## Description

Displays the current slide's speaker notes in a side panel that only the
presenter and moderators see. Presenters can move the meeting presentation to
the previous or next slide from the panel; other moderators receive read-only
notes and slide position.

- The notes keep their formatting (lists, bold, italic, underline,
  strikethrough, superscript, subscript, text color and highlight) and are
  shown under the slide title.
- An "Up next" footer names the next slide, with its thumbnail for the
  presenter.
- The notes can be popped out into a separate browser window. There the
  presenter can also change slides with the arrow keys and Page Up / Page Down.
- The font size can be changed from the panel and is saved in the browser.

## Requirements

- BigBlueButton 4.0.8 or later. The plugin reads the notes from the GraphQL
  type `pres_page_speakerNotes`, added in 4.0.8, which serves them only to the
  current presenter and the moderators of the meeting.
- Speaker notes extraction turned on. It is off by default: turn it on for one
  meeting with `extractPresentationSpeakerNotes=true` in the `create` call, or
  for the whole server with `extractPresentationSpeakerNotes=true` in
  `/etc/bigbluebutton/bbb-web.properties`. See
  [Enable the extraction of presentation speaker notes](https://docs.bigbluebutton.org/administration/customize#enable-the-extraction-of-presentation-speaker-notes).
- Notes come from PowerPoint (`.ppt`, `.pptx`) and OpenDocument (`.odp`)
  presentations converted with the default local LibreOffice conversion. PDF
  presentations have no speaker notes.

## Building the Plugin

To build the plugin for production use, follow these steps:

```bash
cd $HOME/src/bbb-plugin-presentation-notes
npm ci
npm run build-bundle
```

The above command will generate the `dist` folder, containing the bundled
JavaScript file named `PresentationNotesPlugin.js`, the `manifest.json` and the
`locales/` folder. Host them together on any HTTPS server.

If you install the plugin separately from the manifest, remember to change the
`javascriptEntrypointUrl` in `manifest.json` to the correct endpoint.

To use the plugin in BigBlueButton, pass this parameter in the `create` call:

```
pluginManifests=[{"url":"<your-domain>/path/to/manifest.json"}]
```

To load it in every meeting of a server, set the same value in the
`pluginManifests` property of `/etc/bigbluebutton/bbb-web.properties`.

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

The Playwright test runs against a live BigBlueButton server that loads this
plugin and extracts speaker notes in every meeting (`pluginManifests` and
`extractPresentationSpeakerNotes=true` in
`/etc/bigbluebutton/bbb-web.properties`). Set the server URL and shared secret
before running it:

```bash
BBB_URL=https://bbb.example.com \
BBB_SECRET=<shared-secret> \
npm test
```

The test creates and ends its own meeting. `BBB_URL` may be the server root or
the BigBlueButton API root ending in `/bigbluebutton/`.

## Development mode

For running this plugin from source, refer to the
[bigbluebutton-html-plugin-sdk](https://github.com/bigbluebutton/bigbluebutton-html-plugin-sdk)
documentation, section _Running the Plugin from Source_.
