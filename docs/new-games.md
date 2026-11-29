# The 20 new games: design notes

Every game must pass three checks before it ships:

1. **You make decisions that matter.** Not just watching.
2. **You get better with practice.** Skill beats luck.
3. **You want one more go.** A clear score, a personal best, and runs under two minutes.

Shared building blocks live in `src/games/_kit` (crisp canvas, fixed-step loop that pauses with the title screen, saved bests, pen-drawn sprites). Each game has a starter file in `src/games/<slug>/index.tsx`. It isn't listed as playable until `component` is added in `src/games/registry.ts`.

| # | Game | Goal | Controls | The decision | Gets harder by | Score |
|---|---|---|---|---|---|---|
| 1 | Dümdüz / Straight Line | Draw the straightest line you can between two dots | Drag | Speed vs. control | Dots further apart, at angles, then curves to trace | Average distance from the ideal line; streak of "clean" lines |
| 2 | Üst Üste / Stack It | Build the tallest tower before it falls | Drop each object from a swinging hook | When to drop, and what to place where (the next 2 items are shown) | Heavier, rounder, odder items; the hook swings faster | Height in cm |
| 3 | Yankı / Echo | Tap the rhythm back | Tap / Space | Feel the gaps; keep the beat steady | One more beat per round; syncopation; tempo changes | Rounds survived and timing accuracy |
| 4 | Denge / Balance | Keep a broom upright on your pointer | Move the pointer | Small, early corrections beat big late ones | Wind gusts, a heavier head, a shrinking safe zone | Seconds balanced |
| 5 | Rengi Tuttur / Mix to Match | Mix the target colour in as few drops as possible | Tap paint pots, undo | Which colour to add next, and when to stop | Closer targets, fewer drops allowed, white and black added | Match % and drops used, over 5 cards |
| 6 | Karınca Yolu / Ant Trail | Lead every ant home | Place a limited number of crumbs | Where to spend crumbs; dodge puddles and spiders | Fewer crumbs, moving hazards, multiple nests | Ants saved; crumbs left over |
| 7 | Gölge Oyunu / Shadow Match | Rotate an object until its shadow matches the outline | Drag to rotate on two axes | Read the silhouette and plan the turn | More complex objects, a timer, then two lights | Time per puzzle, 8 puzzles |
| 8 | Düğüm / Untangle | Move the dots until no lines cross | Drag dots | Which dot unlocks the knot | More dots and lines each level | Moves and time per level |
| 9 | Yeşil Işık / Green Light | Keep a crossroads moving with no crashes | Tap a road to switch its light | Who goes when; ambulances get priority | More cars, more lanes, rush hour | Cars through before 3 crashes or a jam |
| 10 | Pesten Tize / Low to High | Put the tones in order from lowest to highest | Drag cards, tap to listen | How many listens to spend (each costs time) | More tones, closer pitches | Rounds cleared and time |
| 11 | Patpat / Bubble Wrap | Pop the sheet before it scrolls away | Tap / drag | Chain pops in a row for a combo; tough bubbles need two taps | Sheet speeds up; some bubbles are "don't pop" | Bubbles and combo |
| 12 | Çay Koy / Pour the Tea | Fill each tulip glass to the line, the colour just right | Hold to pour tea, then water | When to stop pouring tea, and when to stop the water | Smaller glasses, a shakier teapot, customers who want strong or light | Line accuracy + colour accuracy, 6 glasses |
| 13 | Martılar / Feed the Gulls | Throw simit pieces so gulls catch them in the air | Drag back and release | Lead the moving gulls; wind | Faster gulls, wind gusts, a greedy gull that steals | Catches out of 20 throws |
| 14 | Park Et / Parallel Park | Park in the gap without touching anything | Steer and drive forward/back | The order of moves; when to turn the wheel | Smaller gaps, a slope, a curb | Score from distance to the curb, straightness, and moves |
| 15 | Yakın Plan / Close Up | Guess the everyday object from a zoomed-in drawing | Type or pick from 4 | Guess early for more points, or wait for more detail | Less detail shown at first | Points per round, 10 rounds |
| 16 | Taş Sektir / Skip a Stone | Get the most skips | Pick a stone, then set angle and speed with a timed press | Flat vs. round stone; angle vs. speed | Choppy water, wind | Number of skips |
| 17 | Domino | Lay out a path that reaches the bell | Drag to draw the path | Spacing: too close jams, too far breaks the chain | Obstacles, stairs, a limited number of tiles | Tiles used; reach the bell |
| 18 | Tek Çorap / Odd Sock | Pair up every sock and find the one that has no pair | Tap two socks to pair them | Scan the patterns quickly | More socks, near-identical patterns | Time, with penalties for wrong pairs |
| 19 | Tam Orada / Right There | Stop the wheel exactly on the mark | Tap | Timing, against rising speed | Faster wheel, smaller mark, reversing direction | Rounds survived and precision |
| 20 | Pervane / Moth | Guide the moth through the night to the lamp without hitting things | Move the pointer (the moth follows the light) | The moth lags behind, so plan your path | Bats, wind, narrower gaps | Distance and lamps reached |

## Pieces to draw (pen line art, `art-src/`)

Each game gets its pieces drawn the same way as the in-game art in `art-src/ingame.py` (transparent line-art sprites in `public/game-art/`):
tower items (book, mug, apple, box…), tap pads, broom, paint pots and card, ants and crumbs, shadow objects, nodes, cars and traffic lights, tone cards, bubbles, tulip glass and teapot, gull and simit, car top views, close-up objects, stones and water, dominoes and bell, socks, wheel, moth and lamp.
