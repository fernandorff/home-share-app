# What's new

🌐 **English** · [Português](CHANGELOG.pt-BR.md)

What changed for people who use Home Share. The app has no version numbers, so entries go by date, newest first.

## December 18 to 22, 2026

### Changed

- **Deleting a payment is now limited.** Only the person who recorded it, the person who paid, or a house admin can delete it. For everyone else the ✕ is gone. If you need a payment deleted, ask one of them. ([#99](https://github.com/fernandorff/home-share-app/pull/99))
- **CSV import refuses unknown platforms.** A row with a platform your house does not have is now rejected. Add the platform in Catalogs or leave the column empty. ([#99](https://github.com/fernandorff/home-share-app/pull/99))

### Added

- Two themes: **Night Ledger** (dark) and **Clarity** (light). Choose one in Settings › Appearance. ([#100](https://github.com/fernandorff/home-share-app/pull/100))
- CSV import uses the platform column, in any letter case and with or without accents. ([#99](https://github.com/fernandorff/home-share-app/pull/99))

### Fixed

- Scrolling a long expense list could stop before the older expenses. It now loads to the end. ([#104](https://github.com/fernandorff/home-share-app/pull/104))
- "By person" could show only part of a month's expenses next to the total for the whole month. It now loads all of them. ([#107](https://github.com/fernandorff/home-share-app/pull/107))
- Some expenses saved up to March 2026 appeared one day early, sometimes in the wrong month. Totals and balances did not change. ([#107](https://github.com/fernandorff/home-share-app/pull/107))
- Clearing the notes of an expense now works. The old text used to stay. ([#99](https://github.com/fernandorff/home-share-app/pull/99))
- CSV import reads "10,50€" as 10.50 instead of 1,050, and keeps notes with more than one line. ([#99](https://github.com/fernandorff/home-share-app/pull/99))
- If your account does not load, a "Try again" button appears instead of a blank screen. ([#99](https://github.com/fernandorff/home-share-app/pull/99))
- The app works better with a keyboard and with screen readers. ([#99](https://github.com/fernandorff/home-share-app/pull/99))
