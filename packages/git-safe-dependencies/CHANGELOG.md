# Changelog

## 1.0.5

### Patch Changes

- [#2165](https://github.com/LavaMoat/LavaMoat/pull/2165) [`43e2f66`](https://github.com/LavaMoat/LavaMoat/commit/43e2f66b42525e07ffc3b2561470019b65c00b7e) Thanks [@lyn1dev](https://github.com/lyn1dev)! - Default workflow scanning directory to `.github/workflows` to prevent false positive errors on non-workflow YAML files in `.github`

- [#2164](https://github.com/LavaMoat/LavaMoat/pull/2164) [`858b3f4`](https://github.com/LavaMoat/LavaMoat/commit/858b3f4e2e1e16c8b79bb7ff4437be27c17a56c7) Thanks [@naugtur](https://github.com/naugtur)! - Split lockfile keys after the package name, preserving scoped names and complete specifiers, including embedded @ characters

- [#2163](https://github.com/LavaMoat/LavaMoat/pull/2163) [`c05aba2`](https://github.com/LavaMoat/LavaMoat/commit/c05aba26b5d98eb1e83ea33079f7df86e9353c21) Thanks [@naugtur](https://github.com/naugtur)! - Recognize plain SSH Git dependencies by protocol ssh:// not just git+ssh://

- Update dependency glob to v14.0.6 [security]

## [1.0.4](https://github.com/LavaMoat/LavaMoat/compare/git-safe-dependencies-v1.0.3...git-safe-dependencies-v1.0.4) (2026-11-16)


### Bug Fixes

* add Node.js v26.0.0 to engines ([1b115cd](https://github.com/LavaMoat/LavaMoat/commit/1b115cd2b69a34aa9c3b2206424231a3e9964086))
* **deps:** update dependency glob to v14 [security] ([#2143](https://github.com/LavaMoat/LavaMoat/issues/2143)) ([6ae20a5](https://github.com/LavaMoat/LavaMoat/commit/6ae20a50011cebe6687ecddf663b567a9a16dbdd))

## [1.0.3](https://github.com/LavaMoat/LavaMoat/compare/git-safe-dependencies-v1.0.2...git-safe-dependencies-v1.0.3) (2026-09-24)


### Bug Fixes

* **deps:** upgrade js-yaml ([#2099](https://github.com/LavaMoat/LavaMoat/issues/2099)) ([b775fc7](https://github.com/LavaMoat/LavaMoat/commit/b775fc7ed7064efe5dbcf45141d69e5a5c15f47d))

## [1.0.2](https://github.com/LavaMoat/LavaMoat/compare/git-safe-dependencies-v1.0.1...git-safe-dependencies-v1.0.2) (2026-09-03)


### Bug Fixes

* **deps:** update dependency js-yaml to v4.3.0 ([#2056](https://github.com/LavaMoat/LavaMoat/issues/2056)) ([b728385](https://github.com/LavaMoat/LavaMoat/commit/b728385ec11cb18d4096e07516684388314da7c9))

## [1.0.1](https://github.com/LavaMoat/LavaMoat/compare/git-safe-dependencies-v1.0.0...git-safe-dependencies-v1.0.1) (2026-06-25)


### Bug Fixes

* **deps:** update dependency js-yaml to v4.2.0 [security] ([#2023](https://github.com/LavaMoat/LavaMoat/issues/2023)) ([bb5a32d](https://github.com/LavaMoat/LavaMoat/commit/bb5a32d179fee8f56045c8625229a90e73b81742))

## [1.0.0](https://github.com/LavaMoat/LavaMoat/compare/git-safe-dependencies-v0.3.1...git-safe-dependencies-v1.0.0) (2026-03-20)


### ⚠ BREAKING CHANGES

* Node.js v18 is no longer supported.

### Bug Fixes

* drop Node.js v18 support across the board ([#1886](https://github.com/LavaMoat/LavaMoat/issues/1886)) ([1190c9b](https://github.com/LavaMoat/LavaMoat/commit/1190c9b58294abc071eadd7cd14ea11bf63d28b4))
* **git-safe:** adapt to github API change ([f5bb92b](https://github.com/LavaMoat/LavaMoat/commit/f5bb92bfa9ede8347311b3eca7b34dc732460f49))

## [0.3.1](https://github.com/LavaMoat/LavaMoat/compare/git-safe-dependencies-v0.3.0...git-safe-dependencies-v0.3.1) (2025-11-19)


### Bug Fixes

* **deps:** fix npm audit issues ([#1853](https://github.com/LavaMoat/LavaMoat/issues/1853)) ([5ba0f2d](https://github.com/LavaMoat/LavaMoat/commit/5ba0f2de62aa4feca86d7f96bcce24f76d6aa624))
* **deps:** update dependency js-yaml to v4.1.1 [security] ([#1851](https://github.com/LavaMoat/LavaMoat/issues/1851)) ([495b1cf](https://github.com/LavaMoat/LavaMoat/commit/495b1cf99723260be117950428ece7d0893dc932))

## [0.3.0](https://github.com/LavaMoat/LavaMoat/compare/git-safe-dependencies-v0.2.2...git-safe-dependencies-v0.3.0) (2025-08-25)


### Features

* **git-safe:** increase resilience against network conditions and gi… ([#1766](https://github.com/LavaMoat/LavaMoat/issues/1766)) ([5a6f9f7](https://github.com/LavaMoat/LavaMoat/commit/5a6f9f73f3ee9a791bbbf2c5426d4403d2f9882a))

## [0.2.2](https://github.com/LavaMoat/LavaMoat/compare/git-safe-dependencies-v0.2.1...git-safe-dependencies-v0.2.2) (2025-05-01)


### Bug Fixes

* **deps:** update dependency hosted-git-info to v8.1.0 ([#1612](https://github.com/LavaMoat/LavaMoat/issues/1612)) ([9bc9538](https://github.com/LavaMoat/LavaMoat/commit/9bc9538fd4dce1141583e57bddd0f05d2e377188))
* **deps:** update dependency lockfile-lint-api to v5.9.2 ([#1625](https://github.com/LavaMoat/LavaMoat/issues/1625)) ([5f57d23](https://github.com/LavaMoat/LavaMoat/commit/5f57d236b09ef86129e63565d1f599bd27aefeb2))

## [0.2.1](https://github.com/LavaMoat/LavaMoat/compare/git-safe-dependencies-v0.2.0...git-safe-dependencies-v0.2.1) (2025-03-11)


### Bug Fixes

* **git-safe:** improve git specifier detection and tests ([#1556](https://github.com/LavaMoat/LavaMoat/issues/1556)) ([aa36b50](https://github.com/LavaMoat/LavaMoat/commit/aa36b507fcdc8eda6326bb243a36ae1b7611e6cd))

## [0.2.0](https://github.com/LavaMoat/LavaMoat/compare/git-safe-dependencies-v0.1.1...git-safe-dependencies-v0.2.0) (2025-01-28)


### Features

* **git-safe-dependencies:** git-safe-actions GH Actions validator ([#1508](https://github.com/LavaMoat/LavaMoat/issues/1508)) ([8f2d074](https://github.com/LavaMoat/LavaMoat/commit/8f2d0740ce45fc62b6d0e87b5578f69e98b11480))

## [0.1.1](https://github.com/LavaMoat/LavaMoat/compare/git-safe-dependencies-v0.1.0...git-safe-dependencies-v0.1.1) (2025-01-15)


### Bug Fixes

* **deps:** pin dependency lockfile-lint-api to 5.9.1 ([f952371](https://github.com/LavaMoat/LavaMoat/commit/f952371cfe802f111f53d50180861c19389ba1b7))

## [0.1.0](https://github.com/LavaMoat/LavaMoat/compare/git-safe-dependencies-v0.0.0...git-safe-dependencies-v0.1.0) (2024-12-20)


### Features

* New tool: git-safe-dependencies ([#1474](https://github.com/LavaMoat/LavaMoat/issues/1474)) ([879060b](https://github.com/LavaMoat/LavaMoat/commit/879060bc6cd6887e560f8ad0bba31f9f3b02e018))

## Changelog
