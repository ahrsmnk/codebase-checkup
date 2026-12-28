---
prefix: UX
label: Usability and accessibility
scopes: frontend, mobile
---

# Usability and accessibility

- Web: can a user do each costly flow with only the keyboard? Is the focus visible, and does it go to and return from popups?
- Does each field have a label, and is its error connected with it for a screen reader? Are tables, buttons, and links real ones?
- Mobile: can a user do each costly flow with VoiceOver and TalkBack? Do icons and custom controls have a name, a role, and a state? Does the screen work with the largest text size, in landscape if it is supported, and with the keyboard open? Are touch targets large enough for the guidelines of the platform?
- Does text have enough contrast? Calculate it from the colors in the code.
- Do loading, empty, error, and refused states exist for each list and form, and do they differ?
- Does an error message say what to do, in the language of the user? Does it name the field?
- Are all texts translated? Compare the keys of the languages with a script. Do dates, numbers, and currencies follow the language?
- Which widths and browsers does the project support? Do not report what it does not support on purpose.
