# Changelog

## 5.0.3

### Patch Changes

- Update dependency resolve to v1.22.14

## [5.0.2](https://github.com/LavaMoat/LavaMoat/compare/aa-v5.0.1...aa-v5.0.2) (2026-11-16)


### Bug Fixes

* add Node.js v26.0.0 to engines ([1b115cd](https://github.com/LavaMoat/LavaMoat/commit/1b115cd2b69a34aa9c3b2206424231a3e9964086))

## [5.0.1](https://github.com/LavaMoat/LavaMoat/compare/aa-v5.0.0...aa-v5.0.1) (2026-04-16)


### Bug Fixes

* **deps:** update dependency resolve to v1.22.12 ([#1951](https://github.com/LavaMoat/LavaMoat/issues/1951)) ([4a06108](https://github.com/LavaMoat/LavaMoat/commit/4a06108834c81c3526385fc4578a44e19caab1cd))

## [5.0.0](https://github.com/LavaMoat/LavaMoat/compare/aa-v4.3.6...aa-v5.0.0) (2026-03-20)


### ⚠ BREAKING CHANGES

* Node.js v18 is no longer supported.

### Bug Fixes

* **aa:** upgrade resolve to v1.22.11 ([#1885](https://github.com/LavaMoat/LavaMoat/issues/1885)) ([dec8e2a](https://github.com/LavaMoat/LavaMoat/commit/dec8e2a760490168d8c3085df58bda708995ff35))
* drop Node.js v18 support across the board ([#1886](https://github.com/LavaMoat/LavaMoat/issues/1886)) ([1190c9b](https://github.com/LavaMoat/LavaMoat/commit/1190c9b58294abc071eadd7cd14ea11bf63d28b4))

## [4.3.6](https://github.com/LavaMoat/LavaMoat/compare/aa-v4.3.5...aa-v4.3.6) (2026-02-05)


### Bug Fixes

* **aa:** normalize root path to not contain a trailing slash regardless of what is provided in input ([#1882](https://github.com/LavaMoat/LavaMoat/issues/1882)) ([567c2b8](https://github.com/LavaMoat/LavaMoat/commit/567c2b8709b0c834e234d5962a7cbe5820b22928))

## [4.3.5](https://github.com/LavaMoat/LavaMoat/compare/aa-v4.3.4...aa-v4.3.5) (2026-01-20)


### Bug Fixes

* performant implementation of getPackageDirForModulePath in aa and minor memoization in lavamoat-node ([#1878](https://github.com/LavaMoat/LavaMoat/issues/1878)) ([467c248](https://github.com/LavaMoat/LavaMoat/commit/467c248a80b4706b6f51da13fca67d1a64c2dc91))

## [4.3.4](https://github.com/LavaMoat/LavaMoat/compare/aa-v4.3.3...aa-v4.3.4) (2025-08-25)


### Bug Fixes

* **aa:** avoid colliding symlinks between tests - cleanup was async and overlapping ([#1747](https://github.com/LavaMoat/LavaMoat/issues/1747)) ([f246c74](https://github.com/LavaMoat/LavaMoat/commit/f246c747efc020192fc76d2c49ad16455bdc15ca))

## [4.3.3](https://github.com/LavaMoat/LavaMoat/compare/aa-v4.3.2...aa-v4.3.3) (2025-06-24)


### Bug Fixes

* add Node.js v24.0.0 to supported engines ([ad9cdcd](https://github.com/LavaMoat/LavaMoat/commit/ad9cdcdf83ccbda8bf2eba427d0c80f761f47a0a))

## [4.3.2](https://github.com/LavaMoat/LavaMoat/compare/aa-v4.3.1...aa-v4.3.2) (2025-03-11)


### Bug Fixes

* **deps:** update dependency resolve to v1.22.10 ([#1535](https://github.com/LavaMoat/LavaMoat/issues/1535)) ([17bee26](https://github.com/LavaMoat/LavaMoat/commit/17bee26ef5d24f8bcc48d4aac0a7e066a8bbf7af))

## [4.3.1](https://github.com/LavaMoat/LavaMoat/compare/aa-v4.3.0...aa-v4.3.1) (2024-12-04)


### Bug Fixes

* **aa:** only require used sync submodule from resolve package ([517efa8](https://github.com/LavaMoat/LavaMoat/commit/517efa8f7e3222e6172dc075430eafa5a5961f47))

## [4.3.0](https://github.com/LavaMoat/LavaMoat/compare/aa-v4.2.0...aa-v4.3.0) (2024-07-11)


### Features

* **allow-scripts:** support Node.js v22 ([0c665ec](https://github.com/LavaMoat/LavaMoat/commit/0c665ec65b635c29f347369809680372c9b58b79))

## [4.2.0](https://github.com/LavaMoat/LavaMoat/compare/aa-v4.1.0...aa-v4.2.0) (2024-03-26)


### Features

* **aa:** Log unknown package dirs in error message ([0fa3283](https://github.com/LavaMoat/LavaMoat/commit/0fa32832a1022c160a8685d56683bac652ce67a5))


### Bug Fixes

* **test/aa:** platform-agnostic path separator ([f4b6eaf](https://github.com/LavaMoat/LavaMoat/commit/f4b6eaf302bc80b017362901a7237e542d143280))

## [4.1.0](https://github.com/LavaMoat/LavaMoat/compare/aa-v4.0.1...aa-v4.1.0) (2024-02-29)


### Features

* **aa:** add custom resolver ([90ed26e](https://github.com/LavaMoat/LavaMoat/commit/90ed26e54b62327a240eed47186541afab4aff24))
* **aa:** support symlinks for workspace and devtime linking compatibility ([66996c7](https://github.com/LavaMoat/LavaMoat/commit/66996c7964fecee08e4fcb0f01ee66047c8d204d))

## [4.0.1](https://github.com/LavaMoat/LavaMoat/compare/aa-v4.0.0...aa-v4.0.1) (2024-01-18)


### Bug Fixes

* **deps:** pin dependencies ([4006c1f](https://github.com/LavaMoat/LavaMoat/commit/4006c1f386c3024e8a8092ded9b98ede20de084e))

## [4.0.0](https://github.com/LavaMoat/LavaMoat/compare/aa-v3.1.5...aa-v4.0.0) (2023-10-18)


### ⚠ BREAKING CHANGES

* The minimum supported Node.js version is now v16.20.0.

### Features

* **aa:** ship generated types ([#638](https://github.com/LavaMoat/LavaMoat/issues/638)) ([d8d5996](https://github.com/LavaMoat/LavaMoat/commit/d8d5996c82c3bca21bd3091bc1f7b3af8db5f591))


### Bug Fixes

* drop Node.js v14 ([#729](https://github.com/LavaMoat/LavaMoat/issues/729)) ([10c667b](https://github.com/LavaMoat/LavaMoat/commit/10c667bd88eaabf60a8fd8e4493cc7676848b201))

## [3.1.5](https://github.com/LavaMoat/LavaMoat/compare/aa-v3.1.4...aa-v3.1.5) (2023-09-14)


### Bug Fixes

* normalize all package versions ([0800c11](https://github.com/LavaMoat/LavaMoat/commit/0800c113c3504af312d904c48eb9a6844b10d6b1))
