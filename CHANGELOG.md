# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## 2027-01-02

### Added

- Optional Mercado Pago donation button in the footer, linking directly to `link.mercadopago.com.ar/hunvee3` ([#39](https://github.com/hunvee3/pnp-studio/pull/39)).

## 2027-01-01

### Added

- A3 page size support and a Preferences modal.
- Target DPI selection with `150`, `300` (default), and `600` DPI in Preferences, applied to Image Cutter and all PDF generation features.
- Global Card Rotation (90° Increments): 0°/90°/180°/270° card rotation in Cards Size & Layout, persisted per project, applied to slot packing, duplex/gutterfold composition, previews, bleed strips, and PDF export ([#29](https://github.com/hunvee3/pnp-studio/pull/29)).

### Changed

- Consistent top-right compact Generate button in Booklet & Markers workspaces ([#33](https://github.com/hunvee3/pnp-studio/pull/33)).
- Modal backdrops enabled by default across all modals (except color-picker modals: Cards Print and Cut Marks) and top-right close button added to all modals ([#36](https://github.com/hunvee3/pnp-studio/pull/36)).

### Removed

- Removed the `staging` environment in favor of `develop` as the release candidate (RC) and isolated feature previews.
