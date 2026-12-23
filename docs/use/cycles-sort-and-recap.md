# Cycles, Sort, Recap and Roadmap

Four pages that help a team plan, tidy up, look back and show what comes next. Turn off the ones you don't use in the team's settings.

## Cycles

A cycle is a round of a week or more. Start one, add the issues you want to finish, and see how it's going. When you finish it, open issues can move into the next cycle or go without one.

## Sort

Sort goes through open issues that nobody has, one at a time. You choose what happens to each:

| Key | Answer                 |
| --- | ---------------------- |
| `1` | Give it to someone     |
| `2` | Put it in this cycle   |
| `3` | Keep it in the backlog |
| `4` | Close it               |
| `S` | Skip it for now        |
| `Z` | Undo the last answer   |

Issues in the backlog come back after 3 months, so nothing is forgotten.

A [connected Claude](../connect/ai-apps.md) can suggest answers. Ask it something like "suggest answers for Sort". You still decide.

## Recap

Recap shows what a team finished in a week, how long it took and who has the move now. A connected Claude can write a short summary to go with it.

## Roadmap

Roadmap shows what a team is making. Nothing is on it until you add it: use **Add issues** on the page, or the Roadmap row on an issue.

An issue's status decides where it goes, so the page keeps itself up to date:

| Status                   | Where it shows |
| ------------------------ | -------------- |
| In Progress or In Review | Now            |
| Todo                     | Next           |
| Backlog                  | Later          |
| Done                     | Shipped        |

On an issue you can write a friendlier title and one line for the people who read the roadmap. Leave them empty to use the issue's own title. Taking an issue off the roadmap keeps what you wrote.

### Share it

Only your team sees the roadmap at first. An owner or admin can make it public from the button at the top right, and then anyone with the link can read it without an account.

The link is short, like `https://ply.example.com/roadmap/app`. An owner or admin can change the last part in the same menu. The old link stops working then, so share the new one.

The public page shows titles, the lines you wrote and the day something shipped. Descriptions, comments, names and issue numbers are never on it. If you didn't write a friendlier title, people read the issue's own title. Making the page private again, or turning Roadmap off for the team, closes the link.
