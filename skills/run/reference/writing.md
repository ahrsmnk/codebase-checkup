# Writing

The reader has little time. Give the result, and stop. These rules use the ideas of ASD-STE100 (Simplified Technical English), without its dictionary. They apply to each text of the audit, also to candidates.

## Rules

1. Write at most 25 words in a sentence. In an instruction or a fix, write at most 20.
2. Give one idea in a sentence, and one instruction in a step.
3. Use the active voice. Say who or what does the action.
4. Start an instruction with the verb: "Add a limit", not "A limit should be added".
5. Use one word for one meaning, and the same word each time. Do not change it for style.
6. Do not put more than 3 nouns together. Write "the limit for sign-in attempts", not "sign-in attempt rate limit value".
7. Use simple tenses. Keep the articles (`the`, `a`) and the word `that`.
8. Use a list for 3 or more parallel items.
9. Write a number or a name in place of "some", "many", "significant", or "robust".
10. Explain a technical word at its first use, when the owner may not know it. Names in the code stay as they are.

If a rule makes a sentence less clear or less correct, break the rule. Do not break the length limits: divide the sentence.

## Leave out

- introductions, repeats, and a summary of the summary;
- the way that you found something, unless it is the evidence;
- praise, and general advice that fits each project;
- the same fact in two places: use a link.

## Example

Too long: "It should be noted that, due to the absence of any kind of idempotency handling, there is a potential risk that refunds could end up being processed more than once in certain retry scenarios."

Good: "The refund request has no key against repeats. When the user sends it again after a timeout, the customer gets the money 2 times."
