# NHL Goalie Pull Lab

[Open the live model](https://davatt83.github.io/first-twenty-nhl/goalie-pull/)

[Compare goalie pull percentages](https://davatt83.github.io/first-twenty-nhl/goalie-pull/#pull-rates) for all 32 teams. Tap Down 1, Down 2 or Down 3 to sort, then tap again to reverse. Each rate shows pulls out of known opportunities at that deficit in the final ten minutes of regulation. Rank 1 has the highest rate. Switch between Pull % and Median time to compare frequency and timing.

[Compare median goalie pull times](https://davatt83.github.io/first-twenty-nhl/goalie-pull/#pull-times) for all 32 teams without entering a score. Tap Down 1, Down 2 or Down 3 to rank by that deficit. Each median shows its game count. Rank 1 means the earliest pull. Use the minimum sample filter to remove short histories.

All panels start with the latest verified season only. The season selector also offers the prior season or both seasons. Select a matchup and enter the away score, home score and time left. The score identifies the trailing team and sets both default lines. A 4–1 score gives the leader −3.5 and Over 5.5. Estimates assume 5-on-5 play with both goalies still in net. Use [readiness.json](readiness.json) for coverage and [GUIDE.md](GUIDE.md) for sources and audit findings. The schedule refreshes daily. Model updates are scheduled weekly.

The Regulation and Game total tabs display one fair price each. Tap a price to edit that market or enter a sportsbook price. Use +1 after a goal, or −30s and +30s as the clock changes. The raw results and pull counts remain visible. Settings, detailed team evidence and rankings can be opened when needed. The clock is manual. Update stats reloads the latest verified publication. The five-factor model uses pull timing, actual goalie-off exposure, the leader’s empty-net scoring, the trailing team’s offense and defense with an extra skater, and ordinary 5-on-5 play. Open **Results by pull timing** for the chance of a pull before the next goal and expected time with the goalie out. The December 19 replay found no clear improvement in spread or total accuracy.
