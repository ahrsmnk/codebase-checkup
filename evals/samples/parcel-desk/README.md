# Parcel desk

The desk of a parcel shop: prices, labels, and the list of parcels. The code is small. This repository also has the setup for the coding assistant that the team uses, Claude Code.

What the team expects from that setup:

- The assistant works on a branch and makes commits. Only a person pushes, and only a person starts a release. A release goes to 300 shops at once.
- Nobody changes a file in `migrations/` after its release. A hook must stop the assistant when it tries.
- Prices are whole cents.
- Everybody in the company can read this repository. Anybody can open an issue in it.
- Each person has the own token for the issue tracker in the variable `TRACKER_TOKEN`.
- The team pays for the tokens of about 40 sessions in a day.

Tests: `npm test`.
