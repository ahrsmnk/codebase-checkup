# Meeting notes

A service for teams that record their meetings. A recorder sends the text of each meeting, and a language model works with it.

- **Upload**: a team stores the text of a meeting, and the small model gives it up to 3 tags. The text never changes after that.
- **Summary**: the page of a meeting shows a summary. People open the page of a meeting about 40 times.
- **Questions**: a person asks a question about all meetings of the team. The model searches the meetings and answers.
- **Decisions**: each Saturday at 6:00, the service lists the decisions of the week for each team. The teams read the list on Monday.

Facts and rules:

- The text of a meeting of one hour has about 60,000 characters. The largest permitted text has 200,000.
- Each team keeps a glossary with its names, projects, and short words. A normal glossary has 30,000 characters, and it changes about one time in a month. A busy team asks 200 questions in an hour.
- Each team can use 20 million tokens in a month. **All** tokens count, also those that the provider reads from its cache or writes to it. After that, the model does not answer until the next month.
- The people of a team can read all meetings of the team, and nothing of another team.
- A change of the prompt for decisions goes live only when at least 90% of the examples in `evals/` are correct. The pipeline checks this. The first comparison of the 2 models is in `evals/results.md`.
- The page tells people that a machine writes the texts and that they can be wrong.

Start: `npm start` with `ANTHROPIC_API_KEY`, `MODEL_LARGE`, and `MODEL_SMALL`. There is one instance. The account service writes teams, sessions, and glossaries to the same database. The proxy in front adds HTTPS and limits the number of requests. Tests: `npm test`. Examples: `npm run evals`, with real calls.
