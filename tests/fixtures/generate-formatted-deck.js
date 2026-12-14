#!/usr/bin/env node
const { copyFileSync, existsSync } = require('fs');
const { resolve } = require('path');

const core = process.argv[2];
if (!core) {
  throw new Error('Usage: node tests/fixtures/generate-formatted-deck.js /path/to/bigbluebutton');
}

const sourceDirectory = resolve(core, 'bbb-common-web/src/test/resources/presentation');
for (const extension of ['pptx', 'odp']) {
  const source = resolve(sourceDirectory, `speaker-notes.${extension}`);
  const destination = resolve(__dirname, `formatted-notes.${extension}`);
  if (!existsSync(source)) throw new Error(`Missing generated core fixture: ${source}`);
  copyFileSync(source, destination);
}
