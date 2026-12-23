# App words: the rules and the word list

Every sentence the app shows follows these rules. They are Simplified Technical English (ASD-STE100) in style, fitted to this
app: we take its style, not its dictionary. Briggsy asked for it on 2026-12-21, while typing his real plan: "Let's figure out
how to get all of the content in STE style language." The entry screens were rewritten by them first (his sit-down's notes 33
to 42). The results pages come next.

The reader is one person: smart, not a finance person, working from a spreadsheet and a pay stub.

## The rules

1. **20 words at most in a sentence.** Aim for 12.
2. **One idea in a sentence. One instruction in a sentence.**
3. **Active voice, and say who.** "B9 adds the tax", never "the tax is added".
4. **Simple tenses:** present, past, future. An instruction starts with its verb: "Enter", "Choose".
5. **One word for one thing, everywhere.** Use the list below. Never a second name for variety.
6. **Three nouns in a row at most.** "The deposit limit for an HSA", not "the HSA annual deposit limit amount".
7. **Condition first, then the action.** "If you have no pension, enter 0."
8. **Keep the small words** (the, a, your). Dropping them saves nothing and reads like a telegram.
9. **Six sentences at most under a box or a heading,** and a list where there are three or more parallel facts. Most boxes
   need one sentence or none.
10. **A label carries the question.** If the help text is what makes the label clear, fix the label and cut the help.
11. **Say the number, not a pointer to it.** Never "the figure above".
12. **A money or tax term keeps its real name** (401(k), HSA, cost basis), with one short plain sentence the first time on a
    page.

**Cut first, rewrite second.** For every sentence ask: does he need it to answer this box, or would he answer wrong without
it? If neither, cut it.

**Never cut a fact that keeps the answer honest.** Calm but wrong is the one sin here. A sentence that says what to include,
what to leave out, what B9 assumes, or which way a guess leans holds a fact. When you cut or reword one, know where that fact
lives now, and check it against the code once. Facts are protected; sentences are not. No wording in the app is Briggsy's
ruling, whatever a comment or a test says. A layout never decides what gets cut.

**When one card gets a basic, its twin gets it in the same build.** The audit's first finding: "the cards share their boxes,
but not their rules." A choice of month or year, a line-by-line list, a Delete: if one card has it, check the card beside it.

## The word list

| Use | For | Not |
|---|---|---|
| Enter | typing a figure or name | type in, input, give, provide, fill in |
| Choose | picking from options | select, pick |
| Add / Delete / Save | the buttons | create, remove, submit |
| you / the two of you / a first name | the people | client, co-client, household, spouse, owner (where a name fits) |
| B9 | the app doing something | the tool, the plan, the engine, we |
| your plan | what he is building | scenario, projection |
| stop working | the date work ends | retire, separation, work-stop |
| Expenses while you work / Retirement expenses | the two spending cards | living expenses, pre-retirement, budget |
| line | one row of an itemized list | item, entry |
| One figure / Line by line | the two ways to enter spending | budget |
| health premiums | what cover costs | insurance costs, coverage cost |
| cover / marketplace cover | the health plan / one bought on healthcare.gov | |
| medical costs you pay yourself | doctor, dentist, prescriptions | out-of-pocket, OOP |
| can't be cut | the spending a bad year must still pay | has to hold |
| balance | what an account holds today | value today, amount |
| deposit | what goes into an account | contribution, saving |
| Each month / Each year | the unit choice | monthly, annual, per year |
| How often? | the unit choice's question, on every card | |
| Not answered yet | a blank that is owed | |
| If one of you works longer | the card about the second stop, on Income and on Goals | |
| passes / on your own | one of the two dying | dies |
| long-term care | help with daily living, at home or in a care home | LTC, nursing care, elder care |
| the last years of life | when B9 charges long-term care | end of life, final years |

A page heading is the step's name: "Expenses", not "Spending". The same for the other five.

## Where the words live

The strings are in `src/ui/copy.ts`: search it by key, don't read it whole. `src/ui/__tests__/copyGuard.test.ts` holds the
word checks that are automated. A test that quotes a sentence by hand goes red when the sentence changes (one reached CI
on 2026-12-22): grep the old words across `src` and `e2e` before a push.
