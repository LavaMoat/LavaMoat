# Changelog

## 0.9.1

### Patch Changes

- [#2166](https://github.com/LavaMoat/LavaMoat/pull/2166) [`971fcd3`](https://github.com/LavaMoat/LavaMoat/commit/971fcd374938db8626b4c0a8ed831f9e9d7585ea) Thanks [@jase88](https://github.com/jase88)! - Keep existing release age gate values (`minimumReleaseAge`, `npmMinimalAgeGate`, `min-release-age`) and their comments instead of overwriting them. Any existing value counts as satisfied by `harden check`; all other settings are still enforced.

- [#2156](https://github.com/LavaMoat/LavaMoat/pull/2156) [`414dd04`](https://github.com/LavaMoat/LavaMoat/commit/414dd043911f8d96cefc9bdd9cdacc18c8b95992) Thanks [@naugtur](https://github.com/naugtur)! - Omit flags that currently used node.js version doesn't recognize or allow in NODE_OPTIONS

- Update yarn monorepo

## [0.9.0](https://github.com/LavaMoat/LavaMoat/compare/harden-v0.8.1...harden-v0.9.0) (2026-11-16)


### Features

* **harden:** fall back on detected package manager more eagerly ([d69c7a0](https://github.com/LavaMoat/LavaMoat/commit/d69c7a07ba3628ded9d05d003977a63ba6cbf78f))
* **harden:** runner accepts new bins if they are not collisions ([c51399e](https://github.com/LavaMoat/LavaMoat/commit/c51399eea88d12124e645b861a14731e63655fcd))
* yarn plugin and npm PATH overrides preventing more classes of bin script confusion ([0017eab](https://github.com/LavaMoat/LavaMoat/commit/0017eab1210020b085eea08ebaf62c64c5382c45))


### Bug Fixes

* **deps:** update dependency semver to ^7.8.4 ([#2112](https://github.com/LavaMoat/LavaMoat/issues/2112)) ([761f969](https://github.com/LavaMoat/LavaMoat/commit/761f9691bdf5e3527fde2e0aa82cb65b32ab40a9))
* **harden:** avoid bin snapshot failure in workspace ([8edaa69](https://github.com/LavaMoat/LavaMoat/commit/8edaa6955e1309b5874cb2bf77e82df83b1e3f96))
* **harden:** report selected package manager in harden check ([0320ecd](https://github.com/LavaMoat/LavaMoat/commit/0320ecde8ce1a438a1bf39cea0b810711589a9b4))

## [0.8.1](https://github.com/LavaMoat/LavaMoat/compare/harden-v0.8.0...harden-v0.8.1) (2026-10-08)


### Bug Fixes

* **yarn:** avoid attempting to run scripts on yarn update-lockfile mode install ([4d92634](https://github.com/LavaMoat/LavaMoat/commit/4d92634efa023549793cf1fb0f8beed04482153b))

## [0.8.0](https://github.com/LavaMoat/LavaMoat/compare/harden-v0.7.0...harden-v0.8.0) (2026-09-24)


### Features

* **harden:** extend script configs ([#2116](https://github.com/LavaMoat/LavaMoat/issues/2116)) ([92ef20f](https://github.com/LavaMoat/LavaMoat/commit/92ef20f65246249a9a1ba327213d23845fdff572))


### Bug Fixes

* **deps:** update dependency yaml to ^2.9.0 ([#2113](https://github.com/LavaMoat/LavaMoat/issues/2113)) ([dc9eaea](https://github.com/LavaMoat/LavaMoat/commit/dc9eaea6baa593d6bf18dc81f88c960ce74d56bd))
* **harden:** --allow-fs-tmp needs to explicitly set read and write ([#2104](https://github.com/LavaMoat/LavaMoat/issues/2104)) ([1d80119](https://github.com/LavaMoat/LavaMoat/commit/1d80119f5c628227272764dbd72d83618967af35))
* **harden:** avoid test flakiness by relying less on one run per process ([#2103](https://github.com/LavaMoat/LavaMoat/issues/2103)) ([7014109](https://github.com/LavaMoat/LavaMoat/commit/7014109b4758454f2a1175056482b5e14e9e6f3e))
* **harden:** improve shell-script location resolution in npm ([#2109](https://github.com/LavaMoat/LavaMoat/issues/2109)) ([9804a25](https://github.com/LavaMoat/LavaMoat/commit/9804a25d6a40851507a2b2c691b2474caf1fafec))
* **harden:** use the project root for `projectRoot` in the Yarn runner plugin ([#2090](https://github.com/LavaMoat/LavaMoat/issues/2090)) ([8fa1e34](https://github.com/LavaMoat/LavaMoat/commit/8fa1e34d4a32d5f68aae469bf2453ddf2d9c98f0))

## [0.7.0](https://github.com/LavaMoat/LavaMoat/compare/harden-v0.6.0...harden-v0.7.0) (2026-09-03)


### Features

* @lavamoat/harden ([#2034](https://github.com/LavaMoat/LavaMoat/issues/2034)) ([70bcb21](https://github.com/LavaMoat/LavaMoat/commit/70bcb21aa71d8b365a059f3253eba7db81c95dee))
* **harden:** check --json option ([fa38250](https://github.com/LavaMoat/LavaMoat/commit/fa38250a19328be9c542b4c909b29e2386657207))
* **harden:** runner scriptsConfig wildcard matching by prefix ([399ea12](https://github.com/LavaMoat/LavaMoat/commit/399ea12d067229ed7666294e38159851732deaa1))


### Bug Fixes

* avoid accumulating NODE_OPTIONS ([400a836](https://github.com/LavaMoat/LavaMoat/commit/400a836bad09d347a7b81b492d8e721a1edef9e7))
* **harden:** cleaner PATH handling ([1a0a907](https://github.com/LavaMoat/LavaMoat/commit/1a0a90753e8e562c1a7bfd01cda65502d7190549))

## Changelog
