---
prefix: COR
label: Correctness
scopes: frontend, mobile, backend
---

# Correctness of the costly flows

Most expensive defects live here, and structure reviews do not find them. Follow each flow with real values. Try to make the stored result differ from what the user saw or decided.

## Numbers and money
- Is the same amount calculated in more than one place? Compare order of operations, rounding, and the number of decimals. Run both with the same table of values.
- Which type holds the amount? Where does it become a floating-point number or text?
- What does an input field do with a comma, a point, spaces, a minus, an exponent, an empty value, and pasted text?
- Is a currency, a unit, or an asset always kept together with its amount? Can a record of one currency be linked to another?
- Which rate or price is used: the one the user saw, or a newer one? Does the pair fit all fields of the record?

## State while the user works
- When data loads again in the background, does it replace what the user typed or selected?
- When one field changes, which other fields are calculated again? Do they use the new value? Is a value that the user typed or a linked record gives overwritten?
- What happens when answers arrive late, or in another order?
- Edit a saved record: is each field loaded, shown, and sent back? Open and save with no change. Is the record the same? Look at lists with 0, 1, and many items, and at text that is split or cut.
- Change the type of a record, go back, select the same value again, or open a second tab.

### Table of changes
For each editor of a costly flow, make a table and run it with a test. The rows are the fields that a user can change. The columns are: a new record, a saved record, and a record that is filled from a linked record. In each cell: which other fields are calculated again, from which source, and is that correct? Do each change 2 times, change back to the old value, and do it before and after the slow answer arrives. Include the currency, the asset, the type, and the rate.

## Time
- Which code depends on today, the current year, the time zone, or the length of a month? Run it with 1 January, 31 December, 29 February, and a change of summer time.
- For each use of the clock in the list: what does the user lose on the first day of the next year, month, and day? Look at limits of date fields, default periods, and "this year".
- Does a typed date or period have the same effect as a selected one?
- Are periods inclusive on both ends, on both sides?
- Are dates that do not exist refused?

## Rules
- Which status changes are possible, and where are they checked? Can a finished record still change?
- Which roles use the flow? Follow it as the role with the fewest permissions, not as an administrator. What does the screen do with a refused request: does it use a default value with no message? Check each request of the flow against the roles in the list.
- What occurs 2 times when the user clicks 2 times, sends again after an error, or when a message is delivered 2 times?
- Do failed or empty results look like success, like 0, or like an empty list?
