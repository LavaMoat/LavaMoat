---
'@lavamoat/node': minor
---

Adds proper support for `.ts`/`.mts` sources in the entry package. Such files will be type-stripped via Node.js' facilities (you may see an "experimental" warning when used). All limitations and requirements of Node.js' facilities apply.

Both runtime and policy generation will now throw an error if a module attempts to import a TypeScript module from within a `node_modules` directory, mimicking Node.js' behavior. This includes untrusted entrypoints in `node_modules`.

No special flag is required to use this feature; it is enabled by default.

All `.ts` sources are handled as if they were ESM modules; `.cts` sources are unsupported.
