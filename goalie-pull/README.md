# NHL Goalie Pull Lab

[Open the live model](https://davatt83.github.io/first-twenty-nhl/goalie-pull/)

All panels start with the latest verified season only. The season selector also offers the prior season or both seasons. Select a matchup and enter the away score, home score and time left. The score identifies the trailing team and sets both default lines. A 4–1 score gives the leader −3.5 and Over 5.5. Estimates assume 5-on-5 play with both goalies still in net. Use [readiness.json](readiness.json) for coverage and [GUIDE.md](GUIDE.md) for sources and audit findings. The schedule refreshes daily. Model updates are scheduled weekly.

Regulation spread opens by default. Game total shows half-goal Over prices. The live summary shows how often the trailing team pulled from the selected clock and how often its next pull occurred at that deficit in the final ten minutes. Expand the records to inspect the games.

League prices remain primary. Compare the experimental matchup row for spread, Over, next goal and the leader scoring into an empty net. Expand the odds explanation for sequence counts, pull timing and scoring adjustments. The accuracy panel tracks both methods and separates new games starting December 20, 2026. Read [the guide](GUIDE.md) for assumptions, tests and limits.
