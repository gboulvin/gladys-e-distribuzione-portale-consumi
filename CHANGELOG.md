# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-16

### Added

- First version of the e-distribuzione Portale integration: hourly electricity consumption of Italian meters (one device per POD, 30-minute and daily kWh features).
- Scene triggers `new_consumption` and `portal_error`, scene action `refresh_consumption`, dashboard widget `consumption`, and a "Test the connection and refresh" action.
- English, French, German and Spanish texts, documentation and cover image.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1): no upgrade.

### Removed

- The template's demo devices, weather example, scenes and widget.

[Unreleased]: https://github.com/gboulvin/gladys-e-distribuzione-portale-consumi/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-e-distribuzione-portale-consumi/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-e-distribuzione-portale-consumi/releases/tag/v1.1.0
