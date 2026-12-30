# Feature Specification: Manual Printer Calibration Sheet

**Feature Branch**: `009-manual-calibration-sheet`
**Created**: 2026-10-09
**Status**: Implemented
**Supersedes**: 006-printer-calibration, 007-duplex-mark-calibration

## Summary

Automatic deviation calculation (scan upload, mark detection, fitting) is removed. Scans could not provide a reliable physical reference (the scanner crops the paper edges and sheet placement/tilt is inseparable from print rotation). Printer compensation stays exactly as before: Odd/Even X, Y, Rot and Skew fields. The user instead prints a calibration sheet that is designed to be measured by hand.

## Requirements

- **FR-001**: Printer compensation fields (Odd/Even X, Y, Rot, Skew), their math and atoms are unchanged.
- **FR-002**: Automatic calculation of deviations (image upload, analysis, proposals) MUST NOT exist.
- **FR-003**: A "Print calibration sheet" action builds a 2-page PDF (front, back) for the chosen duplex flip (long/short edge), sized to the main PDF page or A4 when none is loaded.
- **FR-004**: The front page has 9 numbered marks (circle, crosshair, center dot) with 1 mm graduations (long tick at 5 mm) on both arms, plus mm rulers (horizontal and vertical, labelled every 10 mm) so no external ruler is needed.
- **FR-005**: The back page has the same 9 marks without graduations so the back dot can be read against the front ticks on a light pad.
- **FR-006**: The dialog explains how to measure and how to convert readings into compensation (enter the opposite of the observed offset; positive rotation is counter-clockwise).

## Acceptance

1. Print both pages at 100%, hold to light, read back-dot offset at each mark in mm using the front ticks.
2. Enter compensation values, reprint, marks align.