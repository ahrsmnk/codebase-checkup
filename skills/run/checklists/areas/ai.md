---
prefix: AI
label: AI features
scopes: frontend, mobile, backend, infrastructure
---

# AI features

Only for a product that calls a language model or another generative model, through a provider, a cloud, or its own server. If the code calls none, write `Not used` in the table "Areas", with the search that shows it. A tool that only the developers use is not a feature of the product.

First make a list of the calls: the purpose, the model, each source of text in the prompt and who can write it, the tools, and where the answer goes. **An answer of a model is text from outside**, as soon as one source in the prompt is from outside. Do not judge if a prompt is "good". Look for what the code permits when the model does the wrong thing.

## Text from outside
- Which text from a stranger comes into the prompt: a message, a mail, a file, a website, a search result, a name of a file, the result of a tool, old messages? Instructions in it can change what the model does. No sentence in a prompt prevents this safely, so look at the effect.
- The dangerous combination is: text from a stranger, access to private data, and a way out (a mail, a web request, an image address in the answer, a public comment). Does one call have all three?
- Can the text of one user come into the prompt of another: shared memory, a stored summary, documents with no filter for the user or the tenant, a cache of answers?

## Tools and rights
- For each tool: does **the code** check that the signed-in person may do this, with an identity from the session? An ID, a role, or an owner that the model gives is not a proof.
- Are limits (amount, number, receiver, address) in the code, or only in the prompt or the description of the tool? A rule in a prompt is not a limit.
- Does each call get only the tools that it needs? Does a tool that only reads have rights to write? Is a tool wider than its purpose (free SQL, a shell, any URL, any receiver)?
- Which effect cannot be undone? Does a person confirm it, and do they see the real values, not a text of the model?
- Are the values from the model checked for type, range, and length before use? Is a tool safe to repeat, when the model or the code calls it again?

## The answer
- Where does it go: HTML, Markdown with links and images, SQL, a command, a file path, an address, a mail? Each place needs the same protection as text from a stranger.
- Is a structured answer checked by the code, also when the provider promises the form? Correct form does not mean correct values: an ID can be one that does not exist.
- **Why did the model stop?** Look at each reason that the provider documents: the limit of length, a refusal, a pause, a form that did not fit. An incomplete or empty answer must not be stored as a result, and a tool call in it must not run.
- What does a failed tool tell the model? If the code hides the failure, the model tells the person that it worked.
- What occurs when the answer is wrong? Who sees it before it has an effect on money, health, law, or a person? Do people learn that the text comes from a machine, and can they reach a person?

## Private data
- Which fields go to the provider? Look at the full object that the code puts in the prompt or the tool result, not at the fields that the prompt talks about. Compare them with what people were told (area `privacy`).
- Secrets, internal addresses, or rules in a system prompt: people can get this text.
- Are prompts and answers in logs or tracing tools? Who can read them, and for how long?

## Cost and limits
- Is there a limit for each person and for all together, in tokens or money, that holds with more than one instance? Is it checked **before** the call? Which entry points start a call without it, also without a sign-in?
- Has each loop of tool calls a largest number of rounds and a time limit? Is the length of the input and of the history limited? What is the largest cost of one request?
- Repeats: does the code repeat on top of the repeats of the SDK? Does a failed job pay for the same work again and again?
- Compare the kind of model and its settings with the task only when the code or the numbers show a waste. Is a repeated long beginning of the prompt cached by the provider? Which small change at its start prevents that?

## Failure and change
- What does a person see when the provider is slow, refuses, or is away? Is there a time limit and another way?
- Is the name of the model a setting? Is it a name that can change its behavior without a release, or one with a published end date? Check the official page of the provider, and give the date.
- Which test or set of examples shows that a change of the prompt or the model did not break the feature? Are the tests of the code around the model real tests: refused calls, wrong values, long answers?

## How to prove
- Do not call the provider, and do not use its key. Replace the client with a fake one that returns the bad answer: a tool call with a foreign ID, a long text that stops in the middle, a refusal, HTML. Then show what the code does.
- Write what the code permits. Do not write that the model *will* do it.
