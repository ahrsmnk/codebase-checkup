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
- Does the count of the use hold all kinds of tokens? Providers report tokens that they read from a cache or write to it in separate fields, and some answers have more fields for thinking or tools.

## Waste of tokens
Fill the table "Model calls" of `DETAILS.md` first: one row for each call. Then look at the calls with the most tokens for each use, multiplied by how often they run. Read the current page of the provider about caching, batches, and prices, and give its address and the date.
- **Same work again**: is a result calculated again when its input did not change: at each page view, for each person, after a restart?
- **Cache of the provider**: which long beginning is the same in many calls? Does something that changes (the time, a name, an ID, an order of tools that is not stable) stand before its end? A marker for the cache does not help then: each call writes the cache and none reads it. Is the beginning long enough for the model, and do calls come before the entry ends? A short prompt needs no cache.
- **Size of the input**: full documents, full rows, or full tool results where a part is enough. In a loop, each result is sent again in each round. Does a chat send its full history without a limit? How many tool descriptions go with each call, and how many does it use?
- **Failed calls**: is a call repeated without a change after an answer that will be the same, for example at the limit of length?
- **Nobody waits**: does a job at night or at the weekend use the normal price, when the provider has a cheaper way for work that can wait?
- **Kind of model**: is there a simple task (choose a label, find a field) on an expensive model, or a model with much thinking? Suggest a test with examples, not a change without one. A comparison that the project already made is an answer.
- **A high limit for the length costs nothing by itself.** The product pays for the tokens that the model writes. A limit that is too low costs more: the cut answer is paid and thrown away.
- Does the project record tokens for each feature, so that somebody sees which one costs the most?

A waste is a finding when the code shows it. Without real numbers of use, calculate one example from the sizes in the code or the documents, say that it is an estimate, and do not promise a saving in money. Its severity is low, or medium when it grows with each user or each round. A wrong count that breaks a limit is a defect like any other.

## Failure and change
- What does a person see when the provider is slow, refuses, or is away? Is there a time limit and another way?
- Is the name of the model a setting? Is it a name that can change its behavior without a release, or one with a published end date? Check the official page of the provider, and give the date.
- Are the tests of the code around the model real tests: refused calls, wrong values, long answers?

## Examples that test the prompt
Some projects call them evals. Read them and their program. Do not run them: they call the provider.
- Does each important call have examples with a right answer or a clear rule for a good answer? No examples at all is one finding for the project, not one for each call.
- **Do they test the product?** The same prompt, model, tools, and settings as the product, from the same place in the code. A copy of the prompt becomes old.
- **Can they fail?** Is there a smallest result, does the program stop with an error below it, and does the pipeline run it when a prompt, a tool, or a model changes? How does it count a failed call or an answer that it cannot read?
- Do the examples have hard cases: an empty or very long text, other languages, two meanings, an instruction from a stranger, a question that must get no answer? Do they come from real use, without personal data?
- If a model gives the marks: did somebody compare its marks with the marks of people?

## How to prove
- Do not call the provider, and do not use its key. Replace the client with a fake one that returns the bad answer: a tool call with a foreign ID, a long text that stops in the middle, a refusal, HTML. Then show what the code does.
- For a waste, record the requests of the fake client: count them, measure their size in characters, and compare the beginnings of 2 requests. Characters are not tokens: write "about" when you convert them.
- Write what the code permits. Do not write that the model *will* do it.
