## Updating SES source transforms

From the repository root, update the lockdown bundle and rebuild the transforms
from the installed SES package:

```sh
npm run --workspace=packages/lavamoat-core lib:ses
```

To rebuild only the transforms from a local SES checkout instead:

```sh
node scripts/bundle-ses-transforms.js /path/to/endo/packages/ses/src
```

This regenerates `lib/transforms.umd.js` from SES's `transforms.js` and
`get-source-url.js`, stripping their imports and `export` keywords. The script
inlines [lib/commons.js](./lib/commons.js), a manually vendored subset of SES's
`commons.js`, limited to the needs of the transforms. Keep it in sync with the
helpers used by those two source files when updating SES.
