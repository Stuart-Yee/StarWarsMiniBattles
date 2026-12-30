# House Rules

Homebrew rules that differ from or add to the book. Each one says if it is built into the app.

## Half-cost specializations

*Not built yet.*

1 SGP buys two specialization points.

By the book, 1 SGP buys one point, and a specialization is a separate skill built on the base attribute. That is what the app does now. It makes a specialization cost as much as raising the whole skill, for a narrower use.

- The two points don't have to go to the same skill. For example, 1 SGP could buy +1 *Blaster: Repeating Blaster* and +1 *Beast Riding: Tauntaun*.
- A specialization builds on the base attribute, not the parent skill. With DEX 2, Blaster +2 and *Blaster: Repeating Blaster* +3, Blaster is 4 and Repeating Blaster is 5.
- **Open:** is an odd point left over simply lost (3 points cost 2 SGP)?
- **Open:** can a specialist's raise buy specialization points at the same rate?

## Repeating Blasters require a specialization

*Not built yet.*

Any weapon with "Repeating Blaster" in its name uses the *Blaster: Repeating Blaster* specialization.

This deliberately changes the book, which says the Blaster skill is fine for Repeating Blasters. By the book, that leaves no reason to take the specialization.

- Without it, the trooper rolls the base attribute (DEX) as if unskilled, even if they have Blaster.
- Currently covers Standard, Tripod-Mounted, Medium and Heavy.

## Walk Rate rounds down

*Built: `calculateWalkRun()` in `unitManagement.js`.*

Walk Rate is half of Move plus DEX. The book doesn't say what to do with an odd Move, so half of it rounds down, as similar rules usually do. For example, Move 15 and DEX 3 gives Walk 10 (7 + 3).
