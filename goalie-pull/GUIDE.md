# NHL Late Game Lab

## December 29, 2026 update

**625 completed 2026–27 regular-season games through December 28 (Toronto).** This refresh adds 36 games and retains all 589 previously accepted games, including the 184 through October 25. Updated 2026-12-29T09:08:56.094382+00:00. All 91 official daily schedules were reconciled. The boxscores, play-by-play, rosters, regulation endings and dated coach assignments were checked. Both official time-on-ice reports were reconciled to the boxscore for each new game. Games requiring shift corrections: 2026020590, 2026020592, 2026020611, 2026020614, 2026020616, 2026020622, 2026020624. Season diagnostics and source evidence are in `audit_2026-12-28/`.

The 2026–27 season contributes 7,929 model states from 541 qualifying games and 481 screened pulls. Both empty-net rankings and the descriptive opponent adjustment cover December 28. The pre-pull five-v2 model and pricing rules are unchanged. Frozen historical validation scores are unchanged. Weekly forward monitoring is separate: v1 from December 20 (44 games) and v2 from December 28 (5 games). Neither a short monitoring window nor descriptive rankings establish predictive improvement.

### Previous releases

## December 27, 2026 · Goalie pulls and score changes

**The two estimates under the prices answer different questions.** “Pull before next goal” means the trailing goalie comes out while the score is still unchanged, including a pull followed by a scoreless finish. “Any pull by end” includes every later tactical pull, even if the score changed first. The median uses only games with a pull.

The history table uses the same definitions in both columns. The selected clock gives the closest historical comparison. The final ten minutes use the first eligible 5-on-5 check with both goalies in at that deficit, at 30-second intervals. The samples overlap. Each game counts once per column. Expand the game list for the starting score, pull clock and margin, and regulation final. The trailing team appears first. If the goalie had already returned, the record concerns the next pull.

A pull after scoring and reducing the deficit counts as a separate outcome. Pulls after falling further behind and pulls after both teams score and restore the same gap get their own rows when observed. Unclear decisions are excluded from pull percentages. Known game results still count for the markets. The team rankings retain their existing question about the margin at the next pull, including restored margins.

For New Jersey down three at 6:00, the verified sample through December 21 has three games. None had a pull before the next goal. New Jersey reduced the deficit to two before pulling in two games and kept its goalie in for the third. All three had another goal. The leader covered −3.5 in zero games. These are raw records against all opponents and both venues. They are too small to set a price on their own.

### How the price changes

The live engine (five-v2) still weights whole game histories and issues one fair price per market. It retains the five factors described below, including the pull-before-goal adjustment, time out of net, voluntary returns and scoring rates. The old version grouped all pulls after a goal. The new version separates games where the trailing team scored first from those where the leader scored first. Within each group it estimates how often the next pull came with a narrower, wider or restored deficit, or never happened. A later pull cannot give extra weight to the event of having already scored.

For each first scorer, start with the shares of the four outcomes after adjusting for execution and return timing. Blend those shares with the corresponding team, coach and opponent counts using the existing 32-game prior. In a group with total matched weight n, the adjusted share for a category is (32 × starting share + matched weight in that category) / (32 + n). Absent paths are never created. The two groups each keep their total probability. The resulting weights are shared across spreads, totals, next goal, empty-net goals and timing. Unclear decisions retain their original market weight.

The over counts each goal once. At 4–1, a goal by the trailing team clears Over 5.5. A subsequent empty-net goal makes it 5–2 and the leader still misses −3.5. Historical total records use the same number of additional goals required from the selected clock. They follow the chosen line and settlement rule even when a past game's starting score differs.

### Validation and coverage

The underlying game data and refresh timestamp are unchanged. The latest verified data cover 589 completed regular-season games through December 21. The weekly walk-forward comparison against five-v1 covered 3,997 states in 314 games from November 1 through December 21, with training through the preceding Monday. Each game had equal weight after averaging its states. Of these states, 1,697 were provisional.

| Market | Previous Brier score | Revised Brier score |
| --- | ---: | ---: |
| Leader extends the margin | 0.208410 | 0.208483 |
| At least one more regulation goal | 0.182135 | 0.182139 |

Lower is better. Both changes are very small and both paired 95% intervals include zero. The replay provides no clear evidence of improved accuracy or a betting edge. The system checks 11,550 known pull observations across both seasons against the recorded pull deficit. Multiple clocks can belong to the same game.

The source package keeps the December 20 monitoring window for five-v1 in five_v1_monitor.json and the December 21 snapshot in five_v1_validation_2026-12-21.json. The revised rules start their separate forward window December 28. The weekly and daily comparisons against the original pre-five-factor model remain in five_validation.json. The direct v1 versus v2 comparison is in sequence_validation.json. No validation score feeds into a live quote.

## December 22, 2026 update

**589 completed regular-season games through December 21 (Toronto).** The 54 new games join all 535 previously accepted games, including all 184 through October 25. Updated 2026-12-22T09:07:09.306609+00:00. The official schedules, dated coaches, final scores, regulation endings, rosters and shifts were reconciled. For each addition both official time-on-ice reports were checked against the boxscore. Diagnostics are in `audit_2026-12-21/`.

The model and descriptive rankings cover December 21. The current season contributes 7,471 states from 511 qualifying games and 452 screened pulls. Choose a matchup and enter scores and regulation time. The live screen defaults to the current season and a single pre-pull 5-on-5 fair price per outcome. Season-specific coach and team histories remain selectable. Update stats reloads the published files. The weekly forward replay beginning December 20 now has 14 games and 180 states. Both the spread and total Brier-score difference intervals include zero; this does not establish an improvement. Frozen historical scores and pricing rules are unchanged. The official time-on-ice reports resolved shift discrepancies in games 2026020563 and 2026020565.

### Previous releases

## December 20, 2026 · Goalie pull rankings

[Open the rankings](https://davatt83.github.io/first-twenty-nhl/goalie-pull/#pull-times) or expand **Team rankings · Pull times, rates & empty nets** below the calculator. You can compare all 32 teams before entering a score. Each deficit shows the median time left, how many games contributed to that median, the pull percentage and the number of pulls out of known opportunities. On a phone, the rate is just below the time.

Tap **Median** or **Pull %** under **Down 1**, **Down 2** or **Down 3** to rank teams. Tap the same heading again to reverse the order. Tap **Team** for alphabetical order while keeping the current ranks. The table starts with down-one medians for the current verified season. The [pull percentage link](https://davatt83.github.io/first-twenty-nhl/goalie-pull/#pull-rates) opens the same table ranked by down-one frequency.

The minimum applies to the selected stat and deficit. For **Median**, it sets the minimum number of qualifying first pulls. For **Pull %**, it sets the minimum number of known opportunities. The other stat remains visible. Sorting and filtering leave the score, clock and live prices unchanged. The season setting applies across the calculator.

For example, through December 14, Calgary's 2026–27 results were as follows.

| Deficit | Median time left | First-pull games | Pull rate | Pulls out of known opportunities |
| --- | ---: | ---: | ---: | ---: |
| Down 1 | 1:40 | 5 | 71.4% | 5 of 7 |
| Down 2 | 2:49 | 3 | 50.0% | 2 of 4 |
| Down 3 | 5:36 | 1 | 16.7% | 1 of 6 |

The timing and rate samples can differ. A team may have a qualifying first pull without an eligible 5-on-5 check at that deficit. A later pull after a goalie return can also count toward the rate even though only first pulls qualify for the median. Each stat shows its own sample. A dash affects only the stat with no qualifying observations.

### How often teams pull

Each percentage shows how often a team pulled at that deficit. The numbers below each percentage give **pulls out of known opportunities**. For example, through December 14, 2026, Calgary pulled down three in **1 of 6** opportunities (16.7%). A zero means the team had known chances and never pulled at that deficit. A dash means there were no known chances. Amber counts flag one or two chances.

Each team can have one opportunity per game for each deficit. We use the first 5-on-5 observation with both goalies in, checked every 30 seconds during the final ten minutes of regulation. A brief chance between checks may be missed. A success means the team's next tactical pull came at the same deficit. A pull at another deficit or no pull counts as a miss. A team that put its goalie back in can qualify for a later pull. Unclear decisions are excluded. These are the same records shown under the calculator’s team history for that deficit.

When sorting by Pull %, rank 1 has the highest exact rate. Tied rates share a rank, with the larger sample shown first. The minimum applies to known opportunities in the selected column. The NHL row pools pulls and chances across all clubs, even when a filter hides teams. Both seasons combined also pools the underlying records.

| 2026–27 through December 14 | Pulls | Known chances | Pull rate | Unclear decisions excluded |
| --- | ---: | ---: | ---: | ---: |
| Down 1 | 163 | 236 | 69.1% | 44 |
| Down 2 | 107 | 180 | 59.4% | 26 |
| Down 3 | 30 | 164 | 18.3% | 12 |

### Median goalie pull times

**When sorting by Median, rank 1 means the earliest median pull**, with the most time left in regulation. Exact ties share a rank. Each time has a count of games with a qualifying pull. A dash means there was no qualifying pull in the sample. The minimum-games filter applies only to the selected deficit and recalculates ranks among the teams shown. The NHL row uses every qualifying game in that season, including games from clubs below the minimum.

Each team contributes at most one observation per game. We use its first screened tactical pull when it begins in the final ten minutes of regulation and includes verified 6-on-5 play. We group by the deficit at that pull. If the first screened pull fails to qualify, a later pull cannot take its place. The sample excludes games with no qualifying pull. It describes **when** a team pulled, while the calculator’s opportunity records describe **how often** it pulled.

Half-seconds are exact medians of two middle observations. The individual team detail view rounds to the nearest second. In the combined view we pool both seasons’ game records. The live clock estimate also accounts for the score and time left, and can differ from the raw first-pull median.

Through December 14, 2026, the current-season medians for the NHL were **1:53.5** down one (158 games), **3:03** down two (106) and **4:40** down three (26). Only 19 teams recorded a qualifying pull down three. The highlighted counts flag just one or two games. Sorting and sample filters leave fair prices unchanged. The season setting applies across the calculator.

## December 19, 2026 · Faster live entry

Select today's game and enter the away score, home score and time remaining. You can type **4-1** straight through from the away box, paste the pair into either box, or enter each score separately. Tap **+1** after a goal. Select a clock from 0:30 to 10:00 or adjust it with **−30s** and **+30s**. The clock is manual and a new game starts at 3:00. Choose **Pick teams manually** at the bottom of the game menu for any other matchup. The standalone HTML also supports manual entry without an internet connection.

**Regulation** and **Game total** show one fair price per line side by side. Tap either to edit that market or compare a sportsbook price. Open **Next goal** for the three possible outcomes. The season and **Settings** control below the clock lets you change the odds format, stats season, coach and game situation or export a single estimate. Switch to decimal there if you prefer. The default uses American odds and the latest verified season only.

## How the five factors set one price

A goal can come before a goalie pull, and a team can pull without another goal. **Pull by end** includes any later tactical pull, even after the score changes. Open **Results by pull timing** for the chance of a pull **before a goal**, the team’s raw record, and average time with the goalie out. The average includes returns and repeat pulls. A team can pull at 2:55 yet play much less than 2:55 with the net empty.

For **Utah 2 at Edmonton 5 with 4:00 left**, using 2026–27 games through December 14, there are 45 comparable games. Utah pulled in all four of its own games. In three the pull came first, and in one Utah scored before pulling. League-wide there were 14 later pulls in 42 resolved games, including nine before any further goal. Three games had unclear decisions. The model gives a **40.1%** chance of any Utah pull and **27.2%** before a goal. It estimates **1:21** of empty-net play if Utah pulls and **0:32** averaged over all resolved scenarios, including zero for no pull.

| Regulation outcome | Raw record | Model probability | Fair American odds |
|---|---:|---:|---:|
| Edmonton −3.5 | 10 of 45 | 24.0% | +316 |
| Over 7.5 | 21 of 45 | 50.6% | −102 |

Either team can put the game over 7.5. Edmonton needs to finish ahead by at least four to cover −3.5. The quoted odds come from the unrounded probabilities. All estimates in this example are provisional.

### What changes a game’s weight

The estimator uses complete historical game endings. Each game starts with weight one. If both matchups are within a division or both are across divisions, the game gets an extra n / (n + 100), where n is the number of eligible games. The calculator then applies five factors.

1. **Pull timing.** Among resolved games, the model estimates a pull before the next goal, including a pull followed by a scoreless finish. Within this group it distinguishes pulling in the next 60 seconds from pulling later. Within games with a goal first it estimates a subsequent pull separately. Post-goal pulls by themselves cannot raise the weight of the goal-first group. The extra evidence in each split is 0.65 per matching trailing team, 0.35 per matching coach and 0.20 per matching leader. A team and coach matching together contribute one game. The prior is 32 games at the pooled proportion. Older decisions have a factor of 0.75 in the combined view. Raw counts stay unchanged.
2. **Time without a goalie.** Screened tactical shifts provide the start and end of every remaining absence by the trailing team. We count seconds across all such stretches. Returns without a goal are modeled per second, with a prior of 1,200 seconds at the league rate. The horn and returns on goals end exposure without counting as a non-goal return. Longer and shorter paths receive different weights, even when no one scores. Tactical time includes eligible special teams. Only verified 6-on-5 seconds enter the empty-net scoring adjustment.
3. **Leader scoring into an empty net.** The leader’s goals per second against an extra attacker are compared with league rates for leads of one, two, or three to four.
4. **Trailing team scoring and conceding.** The leader’s scoring ratio combines with the trailer’s goals-allowed ratio. The trailer’s scoring ratio combines with the leader’s goals-allowed ratio. Each pair uses a geometric mean. This gives separate adjustments for the two scoring directions.
5. **Ordinary 5-on-5 play.** The same two-sided calculation applies to confirmed 5-on-5 shifts, including the time before either team scores or pulls. A later pull cannot make an earlier goal an empty-net goal.

Scoring profiles count each qualifying game once in the selected season or seasons. Each team’s expected goals use its own mix of leads. Rates are pulled toward the league rate using 3,600 seconds at 5-on-5 and 1,200 seconds at 6-on-5. Missing roles are neutral. Rate multipliers are limited to 2/3 through 1.5. We apply them only when the original leader is ahead by one to four. Other goals still count for settlement. The descriptive rankings are separate.

For each scoring direction and the non-goal return rate, the relative likelihood is **m^g × exp(−e × (m−1))**, where m is the multiplier, g is the event count and e is the expected count over those actual seconds at the league rate. We take the square root of the product and limit it to 0.5 through 2 to reduce the impact of noisy rates. We multiply the decision weights by these factors and restore the original total weight of resolved games. Ambiguous decisions retain their starting weights for market results and are excluded from pull and duration estimates.

Every market, settlement rule, return calculation and export uses the same final game weights. There is no separate pull bonus. A win probability is the fraction of weight on winning endings. Fair decimal odds are one plus the ratio of losing weight to winning weight, excluding refunds. If there is no win or no loss, the selection is **Unpriced** and no return is shown. Fewer than 60 games or an effective sample below 40 triggers the provisional label. In the combined view the optional median setting applies additional recency weighting only to pull clock percentiles.

### Pricing replay through December 14, 2026

The weekly replay covers November 1 through December 14. It uses dated coaches and only games from the current season through the Monday preceding each Tuesday refresh. The 3,414 eligible observations come from 268 games, with 696 observations in the last three minutes of 219 games. A game’s observations are averaged before giving each game equal weight. Pull outcomes exclude unclear decisions, leaving 3,013 observations in 245 games overall. Smaller Brier scores mean more accurate probabilities.

| Prediction | Previous method | Five factors | Approximate 95% interval for the change |
|---|---:|---:|---:|
| Leader covers default spread | 0.21006 | 0.20965 | −0.00218 to +0.00135 |
| One more goal in regulation | 0.18632 | 0.18695 | −0.00065 to +0.00192 |
| Pull by regulation end | 0.14859 | 0.14556 | −0.00995 to +0.00390 |
| Pull before a goal | 0.17925 | 0.16562 | −0.02139 to −0.00586 |
| Cover in final three minutes | 0.14480 | 0.14412 | −0.00221 to +0.00086 |
| One more goal in final three minutes | 0.17560 | 0.17503 | −0.00255 to +0.00141 |

The old calculator did not display a before-goal forecast or expected empty-net seconds. For those comparisons we applied its old pull weights to the same outcomes. The mean absolute error for time without a goalie went from 40.0 to 38.8 seconds. The four-minute, three-goal subset had only 25 replay games. The full example above uses all 45 games available through the cutoff, including the earlier training period.

The replay helped us choose more conservative team and division adjustments. It is a development check. Neither overall market shows a clear gain. The daily replay also produced a slightly higher error on both markets than the previous method. The paired intervals ignore shared training sets and repeated opponents. We have no test of returns against real sportsbook lines. The source package includes **five_validation.json** with the daily and weekly results and a separate forward check starting December 20, 2026. The forward check has no observations in this release.

## December 19, 2026 · Regulation markets and pull records

Choose the matchup and enter the **away score, home score and time left**. You can also paste a score such as 4–1 into either box, away team first. For manual entry, select the away and home teams. The calculator detects the leader, trailing team, venue and trailing coach.

**Regulation spread** opens first for a new game. A 4–1 score selects the leader at **−3.5** and **Over 5.5**. The default spread is the negative of the lead plus half a goal in magnitude. The Over line is the combined score plus half a goal. Both lines appear together. A new score resets both lines and clears old sportsbook prices. Clock or tab changes preserve your manual lines. A new matchup clears the scores. Update stats restores both scores and recalculates the defaults.

Blank, tied or invalid scores and leads above four goals produce no estimate. The current score identifies the sides and sets the lines. The historical sample still uses the deficit, clock and selected season across all scorelines.

### Reading a team's pull record

Both records count games across all opponents and venues for the selected season or seasons. The model checks the last ten minutes every 30 seconds with the same deficit, five skaters per side and both goalies in. These checks can miss brief opportunities. Each game counts at most once in each record. The records can overlap.

- **From the selected clock** counts a later tactical pull even if the score changes first. The denominator includes both confirmed pulls and confirmed no-pulls. This is the closest raw comparison for the weighted pull estimate.
- **Down the selected number of goals** starts at the first qualifying check with that deficit in each game. A hit means the next tactical pull occurred down that many goals. A different deficit at the pull or no later pull counts as a miss. The record can include a chance to pull again after the goalie returned.
- **See games and pull times** lists the two samples with links to NHL game reports. A star marks a previous confirmed pull. The breakdown also shows the broader record after excluding those games. Unresolved next decisions are counted separately and excluded from pull rates. A missing team sample has no percentage. Small team samples below 20 known games are flagged.
- First-pull clock medians only describe recorded pulls. A pull between checks can contribute to a median even if no eligible earlier observation exists at that deficit. Timing counts and opportunity records have distinct eligibility criteria.

For example, through December 14, 2026, Calgary's next pull occurred down three in 1 of 6 eligible games with a three-goal deficit. Two had a previous pull down two. Excluding those leaves 1 of 4. At exactly 6:00 the later-pull record was 1 of 2. At 3:00 it was 0 of 1. Calgary had already pulled at 5:36 in the [Anaheim game](https://www.nhl.com/gamecenter/2026020328).

### Reading a price

**Game total** covers half-goal Overs. Select how many more goals either team must score in total, from one to five. At 4–1, one more goal clears 5.5 and two clear 6.5. This label uses the score for arithmetic only. The historical sample still matches the clock and deficit across scores.

Regulation is the default and includes empty-net goals. If your book awards one deciding goal for any regulation tie, select **Include OT / SO (+1)**. The model adds exactly one goal in that case. Check the book's settlement rules. Customer-entered odds are for comparison. The calculator has no sportsbook feed.

For each comparable game, remaining goals equal both teams' final regulation goals minus both teams' goals at the observation clock. The model adds up the final game weights on outcomes that reach the chosen threshold. No fair price is shown when every comparable outcome falls on one side. The totals calculation has been checked for consistency, including the identity between one more regulation goal and the complement of no further goal. Its predictive calibration and profitability have not been independently established.

Spread, Over, next-goal and empty-net results show unweighted hits and games for the selected trailing team, the leading team in its role and the whole league. These groups overlap. Games with an unclear pull can still have known scoring outcomes. The quoted probability uses weighted outcomes. Small records such as 1 of 1 provide little evidence on their own.

This pricing update preserves the data cutoff, verification timestamp, historical outcomes and rankings.


### Where to find more detail

Open **Results by pull timing** to see the raw hit counts for each selection. For Calgary trailing Edmonton 1–4 at 3:00, among 42 games the leader covered −3.5 in 4 of 6 when the goalie left before a further goal, 0 of 3 when a goal came before a later pull, 3 of 31 with no recorded tactical pull and 1 of 2 with unclear status. These counts describe past outcomes and cannot tell us how a game would have ended under a different decision.

**Empty-net scoring & team tendencies** keeps the scoring and conceding histories, next-minute pull forecast and timing details. **Coach history & model details** contains further evidence and the clock comparison. The five team tables live under **Team rankings**. Expand the date at the top of the page for a precise update time. **Update stats** reloads published data. It does not start a fresh NHL data collection.

## Archive · Earlier market weighting comparison

The following is the archived research design and validation record. These comparisons run during model rebuilds and have no effect on the live price, estimated return or user export.

### What goes into each estimate

1. The baseline uses the same clock, margin, season selection and goalie state across all qualifying games. Matching the division context doubles a game's weight. The baseline does not add a team or coach premium.
2. The alternative groups those games by when the trailing team's next confirmed tactical pull happened. A pull before a goal is split into the next 60 seconds and later. A third group includes no later pull or a goal before the pull. The raw hit table separates the latter two. A pull followed by a scoreless finish counts as a pull before any further goal. Unclear pull decisions keep their baseline weights.
3. For resolved games the pull calculation starts with weight 1 and adds 8 for a matching trailing team, 8 for a matching leader and 24 for a matching trailing coach if known. In the combined view the previous season gets a 0.75 factor. For each group the alternative blends that share with the weighted baseline share. The fraction assigned to the pull calculation is its effective sample size divided by that size plus 20. Sparse coach histories can still be noisy. The end-of-regulation pull forecast separately includes decisions made after a goal.
4. Inside each group the alternative accounts for goals and time spent without a goal. Verified shifts supply 5-on-5 and screened 5-on-6 exposure while the original leader is ahead by one to four in the final ten minutes. The calculator compares goals for and against in each team role with expected counts from league rates at leads of one, two or three to four. It adds a prior at the league rate equivalent to 60 minutes at 5-on-5 or 20 minutes at 5-on-6. A missing role contributes a neutral multiplier. The geometric mean of both sides' ratios for each scoring direction is bounded between 2/3 and 1.5.
5. For a scoring multiplier m, observed goals g and league expected goals e over the remaining exposure, the likelihood ratio is m^g × exp(−e × (m−1)). Products for a game are bounded between 0.5 and 2. Each resolved group's weights then sum to its target share. Goals and time outside those two situations still count for settlement but receive no scoring adjustment. The descriptive ranking coefficients never enter the calculation.
6. The same final weights price the spread, total, next goal and empty-net result, including alternative lines and settlement options. The adjustment uses the order of events in historical games. It never assumes knowledge of the next event in the game being priced. A blank or tied score still gives no quote.

The matchup estimate requires two teams, at least 20 matching games, at least 10 resolved pull decisions, at least 10 effective adjusted observations and some team or coach evidence. Otherwise the archived comparison falls back to the previous baseline. The provisional baseline flags remain in force. The shrinkage and minimums above are design choices under evaluation. An estimate with no recorded wins or no losses is **Unpriced**. The calculator then suppresses estimated returns in both the display and export. An observed 100% does not imply certainty. With a next-goal refund, quoted odds exclude pushes while the displayed event probability is unconditional.

### Accuracy and ongoing checks

The source package records the full current-season comparison in matchup_validation.json. From November 1 through December 14, 2026, the Tuesday replay included 3,414 eligible observations across 268 games. Of these, 696 observations from 219 games were in the final three minutes. The experimental method fell back to baseline for 211 and 83 observations respectively. The numbers below are Brier scores. Smaller scores mean lower average squared probability error.

| Regulation outcome | League, last 10 min | Matchup, last 10 min | League, last 3 min | Matchup, last 3 min |
|---|---:|---:|---:|---:|
| Leader covers the default spread | 0.21006 | 0.21122 | 0.14480 | 0.14437 |
| One more goal | 0.18632 | 0.18673 | 0.17560 | 0.17498 |
| Leader scores next | 0.21582 | 0.21670 | 0.14732 | 0.14656 |
| Trailing team scores next | 0.19788 | 0.19747 | 0.09796 | 0.09767 |
| Leader scores into an empty net | 0.20446 | 0.20570 | 0.14078 | 0.14096 |

Each game has equal weight after averaging its observations. Forecasts use only earlier dates in the season and the coach on that game date. The weekly simulation uses games completed through the Monday before the applicable Tuesday refresh. The source also runs a daily simulation. The direction of the small improvement in late covers and Overs held in both tests, but all five weekly comparisons included zero in the approximate paired 95% intervals for both windows. Repeated opponents and shared training periods add uncertainty. This is a retrospective comparison, not a test of betting returns.

The weekly rebuild separately evaluates games dated December 20, 2026 onward using these same rules. That later sample overlaps the cumulative table once results arrive. The comparison always tests the current season on fixed dates, even when viewing a different season in the calculator. The five-factor calculation at the top of this guide supersedes both methods in this archived comparison.


## December 15, 2026 update

**535 completed 2026–27 regular-season games through December 14.** This update added nine games from December 13–14 and retained all 526 previously accepted games, including the October 25 baseline of 184. Successful rebuild: 2026-12-15T09:05:14.892517+00:00.

Choose the matchup, then enter both scores and time left. The default uses 2026–27 only. The prior season and combined sample remain available. Estimates assume regular-season 5-on-5 before the pull. The matchup schedule refreshes separately; Update stats reloads published files.

Daily and weekly NHL schedules and the secondary game list agreed. The audit checked final status, regulation endings, recorded goals, rosters, shifts and all 1,070 dated bench assignments. For every new game, both official time-on-ice reports matched the shift feed's on-ice intervals, and player minutes matched the box score. Previously reconciled shifts were retained unchanged.

The current-season model contains 6,775 situations from 465 qualifying games. The screening found 399 pulls; 382 contributed eligible ranking exposure. Both empty-net rankings and the opponent adjustment cover December 14. Both selectable seasons passed independent reconstruction with no discrepancies. The detailed results are in `audit_2026-12-14/` in the source archive. Historical validation is frozen; these checks do not establish new predictive accuracy.

### Previous releases

## December 13, 2026 update

Choose a matchup and enter both scores and **Time left**. Live estimates assume regular-season 5-on-5 with both goalies in and no active or delayed penalty. This includes the 30- and 60-second comparisons. The historical tables still measure empty-net play for both teams.

The model opens on **2026–27 only**. The Stats season selector changes the live estimates, coach and team histories, scoring table, both empty-net rankings and opponent adjustments together. Select 2025–26 or both seasons to compare. A scenario with no matching games stays unpriced. The recency control applies only when both seasons are selected.

The model includes **526 completed regular-season games through December 12**, including all 485 previously accepted games and 41 additions. The last successful model rebuild was 2026-12-13T16:24:31.577700+00:00. The daily matchup picker is separate. Update stats reloads the published files. Model refreshes are scheduled for Tuesdays at 4 a.m. Toronto time.

### What was checked

- The NHL [schedule](https://api-web.nhle.com/v1/schedule/2026-12-08) matched the full game list by date. Daily and weekly lookups and a secondary schedule agreed. Every game was final, with a complete third period. Shootout deciding points were handled separately from goals.
- We matched 167,489 play-by-play records to [NHL Gamecenter](https://api-web.nhle.com/v1/gamecenter/2026020526/play-by-play), checked 1,052 head-coach assignments against dated [NHL roster reports](https://www.nhl.com/scores/htmlreports/20262027/RO020526.HTM), and verified 21,040 player-game entries and ice times against box scores. Links show one example of each record type.
- The [home](https://www.nhl.com/scores/htmlreports/20262027/TH020526.HTM) and [visitor](https://www.nhl.com/scores/htmlreports/20262027/TV020526.HTM) time-on-ice reports supplied complete coverage for all 526 games. They agreed with 310 shift feeds, filled 201 empty feeds and resolved 15 discrepancies. Each player's total matched the box score.
- Across the two selectable seasons, the independent reconstruction matched all 23,013 game situations, 192 situation-adjusted team indexes and 192 opponent-adjusted indexes. The 2026–27 sample has 6,699 situations from 458 games that met the score, time and manpower criteria.
- Across 5,120 test cases, the default returned the same results as a copy with all 2025–26 observations removed. The historical fitting weights are fixed. Archived validation remains separate from the current sample.

### What changed in the data

We now check for an unresolved delayed penalty signalled **before** the goalie left. Eleven former tactical pulls were removed, five from 2026–27 and six from 2025–26. Six of those plays had entered the rankings. The correction also changed later pull labels on earlier snapshots. We reloaded the NHL's revised play-by-play and shift records. The previously included games had no change to goal totals.

| Regular season | Completed games | Screened third-period pulls | Eligible 5-on-6 episodes | Empty-net goals | Extra-attacker goals | First-pull team-games |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2026–27 through Dec 12 | 526 | 395 | 379 | 167 | 60 | 288 |
| 2025–26 | 1,312 | 966 | 914 | 439 | 145 | 694 |

The rankings require eligible 5-on-6 seconds during the last ten minutes with a one-to-four-goal lead. The first-pull timing table counts a team once per game and has its own eligibility rules. It shows 30 recoveries in the 288 current-season team-games. A recovery means finishing regulation tied or ahead. Game 2026020292 has a same-clock shot and penalty expiry at 7:00 remaining. The model consistently uses the post-event shift at that clock.

### Provenance and limits

The prior five seasons came from the [pinned NHL_DB archive](https://huggingface.co/datasets/RentoSaijo/NHL_DB/tree/6d98a18f82c4e493416a0aba9330243d50e54e12). All 15 files matched their upstream SHA-256 hashes. NHL game IDs, team identities and scores reconciled for 6,560 regular-season games. For 2025–26, all 413,859 play records matched the NHL on the fields used to identify the events. We checked all 1,312 shift charts and roster reports, including 2,624 coach assignments. Eleven games had event-order revisions and five had shift changes. Replaying the revised records left the model states and screened pulls unchanged. Duplicate shifts are merged by player. Game 2025020565 contained unrelated teams in the NHL shift feed. Only the two teams that played contributed.

The frozen research archive has historical limitations. A secondary schedule used Utah's abbreviation for Arizona in 246 games and had 13 dates one day late in 2024–25. The team IDs were correct. The Chicago coach missing from the old assignment file for game 2024020407 was Luke Richardson. Game 2022020567 lacked third-period Islanders goalie coverage and was excluded from training snapshots. These issues do not affect the selectable game samples. The original validation results were reproduced and left unchanged.

The NHL records document events. The model infers tactical intent from those events and shifts. Neither the original validation nor the source checks establish predictive accuracy for this season alone or a betting advantage. User-entered prices, score deficits and clocks are outside the audit.

The source package contains the detailed checks, dated game reconciliation and source hashes in `audit_2026-12-12/`. The [readiness file](https://davatt83.github.io/first-twenty-nhl/goalie-pull/readiness.json) summarizes this release.

---

## Earlier release notes and original research

The material below records earlier versions. Its dates, interface descriptions, sample counts and validation results refer to those versions. Use the summary above for current behavior.

## Release of December 7, 2026

Updated 2026-12-08T23:49:51.902139+00:00. 485 completed current-season games; 4 added, all 481 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules agree. The secondary schedule also agrees at 485 games. New games were verified from official sources. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 485 games and 970 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; mobile Chromium checks passed using the current interface selectors. Model updates are scheduled Tuesdays at 4 a.m. Montreal time; matchups refresh daily.

## Release of December 6, 2026

Updated 2026-12-07T09:32:39.319755+00:00. 481 completed current-season games; 6 added, all 475 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules agree. The secondary schedule also agrees at 481 games. New games were verified from official sources. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 481 games and 962 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of December 5, 2026

Updated 2026-12-06T09:13:20.008824+00:00. 475 completed current-season games; 12 added, all 463 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules agree. The secondary schedule also agrees at 475 games. New games were verified from official sources. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 475 games and 950 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of December 4, 2026

Updated 2026-12-05T09:28:22.115309+00:00. 463 completed current-season games; 4 added, all 459 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules agree. The secondary schedule also agrees at 463 games. New games were verified from official sources. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 463 games and 926 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of December 3, 2026

Updated 2026-12-04T08:46:08.068328+00:00. 459 completed current-season games; 12 added, all 447 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules agree. The secondary schedule also agrees at 459 games. New games were verified from official sources. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 459 games and 918 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of December 2, 2026

Updated 2026-12-03T09:21:14.583019+00:00. 447 completed current-season games; 3 added, all 444 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules agree. The secondary schedule also agrees at 447 games. New games were verified from official sources. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 447 games and 894 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of December 1, 2026

Updated 2026-12-02T08:36:48.624567+00:00. 444 completed current-season games; 9 added, all 435 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules agree. The secondary schedule also agrees at 444 games. New games were verified from official sources. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 444 games and 888 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 30, 2026

Updated 2026-12-01T08:57:10.835139+00:00. 435 completed current-season games; 6 added, all 429 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules agree. The secondary schedule also agrees at 435 games. New games were verified from official sources. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 435 games and 870 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 29, 2026

Updated 2026-11-30T09:08:54.304741+00:00. 429 completed current-season games; 2 added, all 427 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules agree. The secondary schedule also agrees at 429 games. New games were verified from official sources. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 429 games and 858 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 28, 2026

Updated 2026-11-29T08:39:31.335253+00:00. 427 completed current-season games; 13 added, all 414 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules agree. The secondary schedule also agrees at 427 games. New games were verified from official sources. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 427 games and 854 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 27, 2026

Updated 2026-11-28T08:48:10.473126+00:00. 414 completed current-season games; 15 added, all 399 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules agree. The secondary schedule lagged at 399 games; the 15 missing games were verified from official sources. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 414 games and 828 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 25, 2026

Updated 2026-11-26T09:15:48.802376+00:00. 399 completed current-season games; 14 added, all 385 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules and secondary schedule agree. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 399 games and 798 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 24, 2026

Updated 2026-11-25T09:29:39.174316+00:00. 385 completed current-season games; 1 added, all 384 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules and secondary schedule agree. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 385 games and 770 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 23, 2026

Updated 2026-11-24T08:51:47.622085+00:00. 384 completed current-season games; 7 added, all 377 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules and secondary schedule agree. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 384 games and 768 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 22, 2026

Updated 2026-11-23T08:40:30.532300+00:00. 377 completed current-season games; 5 added, all 372 prior games retained, including the original 184-game baseline. Complete official daily and weekly schedules and secondary schedule agree. Final scores, play-by-play totals, rosters, shifts, regulation endings and dated coach assignments verified for all 377 games and 754 team-game assignments. Both descriptive rankings and the experimental adjustment share this cutoff and remain separate from prediction odds. No new predictive validation is claimed. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 21, 2026

Updated 2026-11-22T09:27:55.483179+00:00. 372 completed current-season games; 14 added, all 358 prior games retained. Complete official daily and weekly schedules agree. Final scores, play-by-play totals, rosters, shifts, regulation endings and 28 new dated coach assignments verified; 744 team-game coach assignments covered. The secondary schedule agrees with all 372 official games. Both descriptive rankings and the experimental adjustment share this cutoff, remain separate from prediction odds, and establish no new predictive validation. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 19, 2026

Updated 2026-11-20T08:57:45.057093+00:00. 358 completed current-season games; 12 added, all 346 prior games retained. Complete official daily and weekly schedules agree. Final scores, play-by-play totals, rosters, shifts, regulation endings and 24 new dated coach assignments verified; 716 team-game coach assignments covered. The secondary schedule agrees with all 358 official games. Both descriptive rankings and the experimental adjustment share this cutoff, remain separate from prediction odds, and establish no new predictive validation. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 18, 2026

Updated 2026-11-19T09:19:36.571115+00:00. 346 completed current-season games; 14 added, all 332 prior games retained. Complete official daily and weekly schedules agree. Final scores, play-by-play totals, rosters, shifts, regulation endings and 28 new dated coach assignments verified; 692 team-game coach assignments covered. The secondary schedule agrees with all 346 official games. Both descriptive rankings and the experimental adjustment share this cutoff, remain separate from prediction odds, and establish no new predictive validation. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 16, 2026

Updated 2026-11-17T09:25:21.735263+00:00. 332 completed current-season games; 7 added, all 325 prior games retained. Complete official daily and weekly schedules agree. Final scores, play-by-play totals, rosters, shifts, regulation endings and 14 new dated coach assignments verified; 664 team-game coach assignments covered. The secondary schedule agrees with all 332 official games. Both descriptive rankings and the experimental adjustment share this cutoff, remain separate from prediction odds, and establish no new predictive validation. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 14, 2026

Updated 2026-11-15T09:16:32.171999+00:00. 325 completed current-season games; 14 added, all 311 prior games retained. Complete official daily and weekly schedules agree. Final scores, play-by-play totals, rosters, shifts, regulation endings and 28 new dated coach assignments verified; 650 team-game coach assignments covered. The secondary schedule feed lagged by 9 games; official NHL coverage resolved this delay. Both descriptive rankings and the experimental adjustment share this cutoff, remain separate from prediction odds, and establish no new predictive validation. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 13, 2026

Updated 2026-11-14T09:20:24.299860+00:00. 311 completed current-season games; 13 added, all 298 prior games retained. Complete official daily and weekly schedules agree. Final scores, play-by-play totals, rosters, shifts, regulation endings and 26 new dated coach assignments verified; 622 team-game coach assignments covered. The secondary schedule feed lagged by 2 games; official NHL coverage resolved this delay. Both descriptive rankings and the experimental adjustment share this cutoff, remain separate from prediction odds, and establish no new predictive validation. Frozen validation and model weights unchanged. Engine, rankings and static interface checks passed; full browser testing unavailable because Chromium is missing.

## Release of November 11, 2026

Updated 2026-11-12T08:47:42Z. The current season contains 298 completed games, including 13 additions since November 9. All 285 prior games were retained. Official schedule coverage, final scores, play-by-play, regulation endings, rosters, shifts and 26 new dated coach assignments passed verification; season coverage is 596 team-game coach assignments. Both descriptive rankings and the experimental opponent adjustment cover November 11. Frozen historical validation and live pricing coefficients remain unchanged. Engine, ranking and static interface checks passed. Full browser testing was unavailable; see the browser log.

## Release of November 9, 2026

Updated 2026-11-10T09:03:46.473091+00:00. The current season contains 285 completed games, including 3 additions since November 8. All 282 prior games were retained. Official schedule coverage, final scores, play-by-play, regulation endings, rosters, shifts and 6 new dated coach assignments passed verification; season coverage is 570 team-game coach assignments. Both descriptive rankings and the experimental opponent adjustment cover November 9. Frozen historical validation and live pricing coefficients remain unchanged. Engine, ranking and static interface checks passed. Full browser testing was unavailable; see the browser log.

## Release of November 8, 2026

Updated 2026-11-09T08:57:44.287919+00:00. The current season contains 282 completed games, including 6 additions since November 7. All 276 prior games were retained. Official schedule coverage, final scores, play-by-play, regulation endings, rosters, shifts and 12 new dated coach assignments passed verification; season coverage is 564 team-game coach assignments. Both descriptive rankings and the experimental opponent adjustment cover November 8. Frozen historical validation and live pricing coefficients remain unchanged. Engine, ranking and static interface checks passed. Full browser testing was unavailable; see the browser log.

## Release of November 7, 2026

Updated 2026-11-08T08:45:31.859734+00:00. The current season contains 276 completed games, including 12 additions since November 6. All 264 prior games were retained. Official schedule coverage, final scores, play-by-play, regulation endings, rosters, shifts and 24 new dated coach assignments passed verification; season coverage is 552 team-game coach assignments. Both descriptive rankings and the experimental opponent adjustment cover November 7. Frozen historical validation and live pricing coefficients remain unchanged. Engine, ranking and static interface checks passed. Full browser testing was unavailable; see the browser log.

## Release of November 6, 2026

Updated 2026-11-07T08:49:16.749395+00:00. The current season contains 264 completed games, including 3 additions since November 5. All 261 prior games were retained. Official schedule coverage, final scores, play-by-play, regulation endings, rosters, shifts and 6 new dated coach assignments passed verification; season coverage is 528 team-game coach assignments. Both descriptive rankings and the experimental opponent adjustment cover November 6. Frozen historical validation and live pricing coefficients remain unchanged. Engine, ranking and static interface checks passed. Full browser testing was unavailable; see the browser log.

## Release of November 5, 2026

Updated 2026-11-06T08:53:51.719534+00:00. The current season contains 261 completed games, including 11 additions since November 4. All 250 prior games were retained. Official schedule coverage, final scores, play-by-play, regulation endings, rosters, shifts and 22 new dated coach assignments passed verification; season coverage is 522 team-game coach assignments. Both descriptive rankings and the experimental opponent adjustment cover November 5. Frozen historical validation and live pricing coefficients remain unchanged. Engine, ranking and static interface checks passed. Full browser testing was unavailable; see the browser log.

## Release of November 4, 2026

Updated 2026-11-05T09:19:40.968758+00:00. The current season contains 250 completed games, including 4 additions since November 3. All 246 prior games were retained. The official regular-season schedule, final scores, play-by-play, regulation endings, rosters, shift charts and 8 new game-specific coach assignments were checked. The season total is 500 team-game coach assignments. Both descriptive rankings and the experimental opponent adjustment cover November 4. Historical validation scores and live pricing coefficients are unchanged.

## Release of November 3, 2026

Updated 2026-11-04T09:13:15.082667+00:00. The current season contains 246 completed games, including 30 additions since October 30. All 216 prior games were retained. The official regular-season schedule, final scores, play-by-play, regulation endings, rosters, shift charts and 60 new game-specific coach assignments were checked. The season total is 492 team-game coach assignments. Both descriptive rankings and the experimental opponent adjustment cover November 3. Historical validation scores and live pricing coefficients are unchanged.

## October 25, 2026: 2025–26 onward edition

The public calculator uses only seasons beginning in 2025 or later, including coach profiles and rankings. The original default combined 2025–26 and 2026–27. The December 13 release changed it to the current season. Current-season observations contribute immediately without a minimum per-team sample. The interface reports comparable game counts by season. Conditional pull timing retains the recent-season factor of 0.35 (each 2026–27 observation has about 2.86 times the age weight of 2025–26). Outcome and pull-probability weights are otherwise unchanged.

Nonempty samples below the old thresholds (60 raw / 40 effective games) now show explicitly provisional estimates. Pull medians with fewer than 20 observed pulls are provisional. No observations still means no estimate. These sparse empirical probabilities and prices can be unstable; the combined view supplies more evidence. No artificial games or inferred goal events are introduced.

The verified data-through date is October 30, 2026 after the October 31 refresh. All validation scores below are frozen legacy results, not fresh validation of this restricted model or its provisional prices. Existing fitted settings were retained, not re-estimated using the current season. Historical research artifacts remain in the source archive solely as an audit record; they do not enter the active calculator.

Public page: https://davatt83.github.io/first-twenty-nhl/goalie-pull/

Run `test_recent.js` for this edition's engine checks. The older parity/browser tests describe the superseded multi-season edition. `test_recent_browser.js` exercises the new controls when a Chromium installation is available. GitHub deployment includes the goalie-pull page on every subsequent First Twenty publication; the First Twenty updater does not ingest goalie-pull data.

## Current data update — through October 30, 2026

Successful model refresh: **2026-10-31T07:34:24.879126+00:00**. The season includes **216 completed games**, retaining all 213 previously accepted games, including the 184-game October 25 baseline. All three October 30 matchups (NJD at VGK, WPG at FLA and SEA at CGY) match the [NHL’s complete official schedule](https://www.nhl.com/news/nhl-on-tap-news-and-notes-october-30-2026). No game was omitted. All three required official data because the bulk archive ended October 29.

Official play-by-play and box scores confirm final status, game date, goals and regulation endings. Archived rosters and shift intervals reconcile to official game reports. The 432 team-game coach assignments include a bounded extension for Ryan Craig at Vegas based on the team’s October 30 postgame media availability. These assignments describe dated coaching tenures; not all are independently verified physical bench attendance.

The current-season view contains **2,702 states from 184 qualifying games and 158 screened tactical episodes**. The combined view contains 19,016 states. Predictions and coach profiles use only seasons starting in 2025 or 2026, with a 0.35 recent-season timing factor and provisional small samples. The recent-scope tests passed 113 supported scenarios, 58 provisional. Frozen validation scores are unchanged. Static interface and loader checks passed. Chromium was unavailable; the full interactive browser checks did not run.

Both descriptive rankings and the experimental opponent adjustment share the October 30 cutoff. All three views have 32 teams. Own-net goals mirror defender goals, exposure matches, and first-screened-pull timing rows are unique by team/game. The chronological check trains on 2025–26 and tests on eligible 2026–27 teams; see opponent-adjusted.json for role-specific results. These rankings and presentation panels do not change live probabilities or establish predictive improvement.

## Open and use it

[Open the live calculator](https://davatt83.github.io/first-twenty-nhl/goalie-pull/) to use the daily schedule, opponent auto-selection and rankings. The standalone HTML includes the core figures and markets. The schedule and extended rankings require the published site or the served public_app directory.

1. Select the matchup, enter the away and home scores and choose the regulation clock. Both goalies must still be in net.
2. Check the team opportunity counts. Regulation spread opens first. Choose Game total or Next goal for the other markets. Offered prices are optional.
3. Open the coach settings to verify the coach, game situation or venue. The season selector applies to every panel.
4. Update stats reloads published files. It does not trigger a new model build.

The calculator is a working historical prediction baseline. A single-year quote is an exploratory slice of that year’s games, not a separately validated model. It is **not a proven profitable betting strategy**.

## Supported scope

- NHL regular-season games; final 10 minutes, sampled every 30 seconds, from 0:30 through 10:00 remaining.
- A team trailing by one, two, three or four goals.
- Five-on-five with both goalies in. No active or delayed penalty at the input state.
- Next-goal probabilities for the leading team, trailing team and no further qualifying goal. Both no-goal-loses and no-goal-refund contracts are priced.
- Regulation half-goal spreads from ±1.5 through ±4.5 for either team. The handicap applies to the final score including goals already scored, not just goals after placing the bet.
- Opponent empty-net goal yes/no by the end of regulation from the entered clock. This is distinct from which team scores the next regulation goal. The panel also shows the leading opponent’s observed empty-net episode record.

Unsupported: playoffs, tied games, deficits above four, penalties at the input state, clocks below 30 seconds, live automated feeds, player-specific bets, moneylines and ±0.5/±1.0 spreads. The interface withholds prices for unsupported states or missing observations. Small nonempty samples are marked provisional.

For the supported spread sizes, a tied regulation game cannot change its cover outcome when an OT/shootout winner receives a single deciding goal. Consequently, those full-game spreads can be settled from the regulation margin without modelling which team wins overtime. Confirm that this matches the sportsbook's convention. Because the input requires one team to be trailing, reaching overtime would require a regulation goal first; regulation-only and overtime-inclusive next-goal probabilities therefore coincide in this version. Shootout attempts do not qualify as next goals.

## Actual training data

The original acquisition contains 6,993 games across 2021–22 through 2025–26, including playoffs. The working model filters to regular-season states in its supported domain: **82,941 snapshots from 5,715 games**. These snapshots are not independent games.

Play-by-play is combined with goalie and skater shifts, using rosters to identify goalie player IDs. Player shifts are merged before counting on-ice personnel. Scores at landmarks include goals at that clock; only later goals are future outcomes. The known missing goalie team-game is excluded. Exact goalie-shift boundary snapshots are excluded. Home/away and division membership are known input context. Arizona stays a separate historical team; the two Utah team IDs are grouped under their common Utah abbreviation.

Rule-screened tactical absences must have supporting live empty-net observations and exclude clear delayed penalties, penalty-boundary ambiguity and goal-at-start ambiguity. “Confirmed” in the extraction code means rule-screened, not verified by video. Future uncertain pull labels are marked missing, not silently labelled no pull. The calculator reports their weighted fraction and worst-case bounds for pull-by-end probability.

Current goalie-out eligibility is determined from the current/past state, not by whether a future empty-net goal occurs or whether the absence later ends in a penalty. Future penalties and repeated pulls remain part of actual market outcomes.

## Model mechanics

This is a weighted empirical outcome model, not a neural network or a fixed scoring-rate simulation. It pools games with the same remaining time, score deficit and goalie status, and uses their subsequent observed paths. Those paths naturally include equalizers, goalie returns, repeat pulls and multiple goals.

For a comparable historical game, the weight is:

`(1 + a*same_trailing_team + b*same_leading_team + c*same_venue + d*same_division_status) * recency_factor^(latest_training_season - game_season)`

Each cell contains at most one snapshot per game. Team matching is additive rather than multiplicative, preventing a small exact-match group from dominating excessively. This is league pooling with team/context weighting. Coach matching is added separately to the pull estimator and is an observational predictor, not a causal claim.

Two parameter sets were selected independently on the validation season:

| Component | Trailing-team weight | Leading-team weight | Venue weight | Division weight | Annual recency factor |
|---|---:|---:|---:|---:|---:|
| Pull timing | 8 | 8 | 0 | 0 | 0.75 |
| Market outcomes | 0 | 0 | 0 | 1 | 1.0 |

The market objective combines next-goal log loss and leading-team −1.5 Brier score. The pull objective is Brier score for a pull within 60 seconds among goalie-in states with known pull outcomes. Settings were chosen from 72 candidates on 2024–25, using 2021–22 through 2023–24 for fitting. Final evaluation uses 2025–26 with the first four seasons as its historical pool. The delivered calculator then pools all five seasons with these settings frozen.

**The original fitted league baseline retained no individual team weight for prices.** The team and opponent weights had worsened the chosen validation objective. The separate pull calculation retained them. The experimental comparison uses that information through the order of events and accounts for the two teams’ scoring and conceding histories.

## Held-out results

The test covers **1,134 games and 16,163 snapshots** with at least 60 historical comparison games. Results weight each game equally, averaging its eligible snapshots, rather than allowing long games with many snapshots to dominate. The deployed calculator also requires an effective sample of at least 40.

| Measure (lower is better) | Model | League-only baseline |
|---|---:|---:|
| Next-goal multiclass Brier score | 0.580841 | 0.580922 |
| Next-goal log loss | 0.970074 | 0.970215 |
| Leading team −1.5 Brier score | 0.151605 | 0.151643 |
| Pull within 60 seconds Brier score | 0.042534 | 0.042902 |

These are probability scoring measures, not betting win rates or returns. The baseline pools the same clock/deficit/goalie-status states with no team, venue, division or recency adjustment.

Using 1,000 game-cluster bootstrap draws, the model-minus-baseline next-goal Brier difference has an approximate 95% interval of **[-0.000645, 0.000476]**. The spread difference interval is **[-0.000150, 0.000081]**. Both include zero: there is no clear evidence that these market adjustments beat the simple baseline. The coach addition to the pull forecast is evaluated separately below.

The core markets scored in model selection/testing are regulation next-goal and leading-team −1.5. Other supported spreads and the any-empty-net-goal output are calculated from the same empirical outcomes but were not independently optimized or validated to the same extent. Review the calibration CSV and subgroup sample sizes before treating narrow situations as reliable.

## Reading fair odds and uncertainty

For no-push bets, fair decimal odds are `1/p_win`; estimated return per unit at decimal odds O is `p_win*(O-1)-p_loss`. With a no-goal refund, fair decimal odds are `1+p_loss/p_win`, and the no-goal probability becomes a push. The calculator never conditions away no-goal risk unless the refund rule is selected.

Probability and return intervals use an approximate Wilson interval with effective sample size, computed as `(sum(weights))² / sum(weights²)`. These describe sampling variability only. They do not cover label mistakes, coaching changes, model misspecification, delayed data, stale prices or bet rejection. The refund-return interval conditions on decisive outcomes and treats push probability as estimated/fixed. A boundary probability with no observed wins or losses does not receive a reliable fair quote.

Pull clocks are conditional on a pull occurring. The median and middle-half range are remaining game-clock times, not seconds until the pull. A no-pull probability and the ambiguous-label bounds must be considered alongside them.

Historical coach and team profiles show first classified pull timings, conditional on a classified pull, and opponents' empty-net conversion. They pool different exposure lengths and game situations and remain descriptive.

## Missing features and practical limits

- Dated coach tenures were joined to game dates; coach association can reflect roster, management and game context. One Chicago team-game on 5 December 2024 has no dated coach assignment and uses pooled evidence.
- No pregame strength, injuries, line combinations, possession/zone, standings incentives or current-season live updates are separately modelled.
- Historical live bookmaker prices are not included. ROI, execution quality, suspensions and realistic profitability have not been backtested.
- The latest verified bench assignment supplies the default. Check who is coaching today. A newly hired coach without games in the training sample receives pooled forecasts.
- Next-goal and spread bets from one game are correlated. The calculator does not recommend stake sizes or treat these as independent bets.

## Reproduce and inspect

The source ZIP includes the fitted data, state table, extraction/fitting code, calculator template, engine, validation predictions, calibration tables and test results. No raw 192 MB archive is duplicated; the earlier NHL_Historical_Data_2021-2026.zip supplies raw inputs if rebuilding from scratch.

Python dependencies: pandas, numpy, pyarrow, scipy, lxml. Run `build_states.py /path/to/extracted/NHL_archive`, then `fit_model.py`, `build_coaches.py` (requires the supplied season schedule JSON and dated coach HTML), `fit_coaches.py`, `build_app.py`, and `update_report_coaches.py`. The fitting code does not require an API key. The browser calculator does not require Python. The engine is also importable from Node through `engine.js` and `model.json`.

Sources: [NHL_DB archive](https://huggingface.co/datasets/RentoSaijo/NHL_DB), [nhlscraper documentation](https://rentosaijo.github.io/nhlscraper/reference/gc_play_by_plays.html), [NHL team divisions](https://www.nhl.com/info/teams/). Data is NHL-derived and compiled by RentoSaijo/NHL_DB. No sportsbook integration is implied.

## Coach integration: data and validation

Historical coaching tenures are linked to game dates, then to the trailing team’s coach at that game. The sample includes **65 historical coaches** and **1 unknown assignment among 13,120 team-games**. The unknown game remains in pooled team data without a coach match. [Dated tenures](https://statvault.org/coaches/nhl) and [game dates](https://morehockeystats.com/data/files) are compiled third-party data. The selector uses the [NHL’s 23 June 2026 coach list](https://www.nhl.com/news/topic/offseason/nhl-coaches-2023-24-season-290549742). A temporary bench replacement may be missed in the compiled tenure source.

The pull estimator adds `24 × same_trailing_coach` to its existing additive historical weighting, including matches from a prior team. This weight was selected on 2024–25 from 0, 2, 8 and 24. The next-goal and spread validation selected a coach weight of `0`, so coach selection **does not change baseline odds**. A coach new to the five-season sample has no coach matches; the estimator uses pooled history.

| 2025–26 held-out pull within 60 seconds (lower is better) | Brier score |
|---|---:|
| Previous team/context model | 0.042534 |
| Coach-enhanced model | 0.042103 |

The paired game-cluster bootstrap 95% interval for coach-enhanced minus previous pull Brier is **[-0.000930, -0.000160]**. This measures average predictive improvement, not coach causation or betting profitability. The first model was developed before this retrospective coach study; a later untouched season would provide a stronger independent test.

Coach history shows first classified pull clocks for the chosen coach and team, conditional on pulling. The evidence line shows same-coach comparison games overall and with the chosen team at the exact score and clock. These can be sparse for new hires.

## Single-season trends and the next season

The **Stats season** selector defaults to 2026–27. It filters the live sample, coaching records and all rankings. The other options are 2025–26 and both seasons together.

The original holdout metrics and coach weight selection belong to the **pooled five-season estimator**. The original study did not tune single-year prices separately. See the December 19 comparison for the current-season replay. The same baseline support threshold of 60 matching games and effective sample threshold of 40 applies; a very narrow one-year state may withhold a betting price. Check coach-specific matching game counts: a league-wide one-year sample can be adequate even when a newly hired coach’s matching sample is tiny. Year-to-year movement is descriptive, not a significance test; do not infer a profitable trend from a few cells.

The 2026–27 regular season began **29 September 2026** and expands to **84 games per team / 1,344 games** ([NHL announcement](https://www.nhl.com/news/nhl-announces-2026-27-regular-season-schedule)). This build includes every completed game through **October 25, 2026**, and the calculator exposes 2026–27 as a standalone season filter.

`refresh_season.py` checks the public provider and game-date source. Run `python refresh_season.py --season 2026` to check availability, and use `--refresh` only after complete game and coach coverage is available. `append_official_games.py` can fill a lagging archive from official NHL gamecenter feeds, but it refuses non-final games and still requires complete play-by-play, shifts and rosters. The refresh path was dry-run against all 1,312 completed 2025–26 regular-season games: it rebuilt the same 16,314 qualifying states and 972 tactical episodes without changing the delivered historical model. The script checks completed periods, home/away identities, goalie shifts and dated coaching assignments, rebuilds the 2026–27 state table, replaces this season’s prior partial rows, updates the offline HTML, and leaves the frozen historical validation scores untouched. It aborts if coach assignments are unknown, data is incomplete or an upstream schema has changed. The hosted tool is updated by the scheduled refresh; a downloaded HTML file remains a fixed offline copy. Early-season estimates may have no coach history and insufficient same-year comparison games; select pooled seasons when the year-only view withholds a quote. The expanded 84-game schedule and any concurrent strategic changes can reduce the relevance of older seasons.

## Coach-only profile across teams

The calculator’s **Coach explorer · all teams** lets you select any historical coach independently of the trailing team and opponent inputs. It combines all the teams and years the person coached within the archived 2021–22 through 2025–26 regular seasons. The selected season also filters this profile. The explorer displays teams and games coached, classified first-pull clock medians by deficit, the number of comparable opportunities, and excluded ambiguous pull labels. Choosing a coach here does not change the sportsbook pricing inputs above; use the separate *Trailing head coach* field for that estimate.

For a coach-to-coach comparison, a game qualifies if the team is trailing by one or two goals at **5:00 remaining** with a recognized goalie-in 5-on-5 or goalie-out 6-on-5 state. A screened goalie pull by **3:00 remaining** counts as an early pull. Each game enters once. Pull outcomes marked ambiguous are excluded, but shown separately. There were **3,071** candidate coach-games; **466** had uncertain labels, leaving **2,605 known coach-games**. The league-wide early rate on those known games was **22.4%**. Other scores and manpower situations are outside this particular comparison.

The adjusted comparison starts at the league rate, adds each coach’s average difference from games with the same **season, deficit and home/away status**, and divides that difference by `n + 30` rather than `n` to shrink small samples. Coaches need **at least 30 known qualifying games** to be ranked; **39** passed this cutoff. This is a descriptive standardized rate, not the probability the coach will pull in a live game. Current team, strength, possession, opposition and coaching changes can explain part of an association. The approximate intervals in the explorer resample the coach’s eligible games with the league baseline fixed; they do not account for all model and label uncertainty. Ranks can overlap substantially.

| Earlier group (2021–26) | Known games | Early pulls | Adjusted comparison | Teams in sample |
|---|---:|---:|---:|---|
| Patrick Roy | 37 | 22 | 36.9% | NYI |
| Jim Montgomery | 50 | 20 | 32.8% | BOS, STL |
| Dean Evason | 60 | 21 | 31.1% | MIN, CBJ |
| Paul Maurice | 66 | 22 | 30.7% | FLA, WPG |
| Craig Berube | 79 | 27 | 29.7% | STL, TOR |

| Later group (2021–26) | Known games | Early pulls | Adjusted comparison | Teams in sample |
|---|---:|---:|---:|---|
| Luke Richardson | 53 | 2 | 12.0% | CHI |
| Scott Arniel | 37 | 6 | 14.7% | WPG |
| Lane Lambert | 52 | 6 | 14.8% | NYI, SEA |
| Bruce Cassidy | 80 | 11 | 15.3% | VGK, BOS |
| Mike Sullivan | 70 | 8 | 15.7% | PIT, NYR |

A coach’s median first pull is conditional on a classified pull happening and can be misleading without the no-pull denominator. The 5:00 opportunity measure includes games with no pull, which makes the earlier/later comparison more meaningful. A coach may appear on the list despite moving teams (for example, Jim Montgomery at Boston and St. Louis). Coach identity improved the historical pull forecast on the earlier holdout; this ranking by itself was not validated as a betting strategy.


## Live empty-net goal odds

The opponent empty-net goal estimate is the chance that the leading team scores into the trailing team’s unguarded net at least once between the entered time and the end of regulation. The team may later reinsert its goalie or pull again. The historical scoring rate per empty-net episode and the next-goal probability answer different questions. The planning interface and goalie-out menu are retired.

## League-wide coach pull aggression rank

The coach explorer shows the selected coach's rank across **all teams coached**, with the selected season filter applied. Its standardized early-pull statistic measures the percentage of known games in which the coach's trailing team was down one or two at 5:00 and had pulled by 3:00, adjusted for season, deficit and venue and shrunk toward the league average by 30 comparison games. Higher adjusted rate ranks as more aggressive. This includes no-pull games. The default all-season pool has 68 coach names: 39 meet the minimum 30 known games and receive a **qualified rank** from 1 through 39; 26 more have at least one known game and receive a **provisional position** among all 65 observed coaches; the remaining three have no known comparable games and are unranked. The expandable table includes all 68, shows game counts and makes provisional positions explicit. A single season can have no qualified coaches but still show provisional comparisons. Equal adjusted rates are ordered by larger known sample, then stable coach ID. Rankings are descriptive, not causal, and 466 pooled candidate games had ambiguous labels excluded from the rate.


## Coach behavior after switching franchises

A separate cross-franchise check of 14 coaches with at least 10 eligible games at both stops finds a moderate Pearson correlation **r = 0.45 (p = 0.107)** in adjusted early-pull propensity and a stronger exploratory rank correlation **ρ = 0.71 (p = 0.0048)**. The median first-pull clock has **r = 0.08 (p = 0.797)** between stops. This supports treating coach identity as a modest propensity prior, not a stable exact pull clock. The previously held-out improvement of the coach-weighted pull model is small and includes coaches who never changed teams. Detailed definitions, selected coach comparisons, uncertainty and reproduction are in `NHL_Coach_Portability_Analysis.md` in the source package.


## Compact live workflow

The live controls cover the teams, current score and regulation clock. The season selector appears with the live controls. The score determines the trailing team’s venue. You can override the coach in the advanced settings. Regulation spread, Game total and Next goal appear below the team pull records. The baseline market weights for individual teams, coach and venue are zero, while the pull model retains coach and team weights. Division is the only nonzero historical matching boost for the baseline. This is a fitted-model audit, not a claim that the true effect of home ice or team quality is zero. See `NHL_Live_Interface_Audit.md` in the source package for the input-priority rationale, model limits and interaction checks.


## Strong recent-season weighting for the median pull clock

For a combined sample, the default **Median-clock weighting** is **Strong recent**, available inside the Coach disclosure. The conditional pull-time distribution uses an annual factor of **0.35**: an otherwise identical observation in the newest available season receives 1.00 weight, the prior season 0.35, two seasons earlier 0.1225, three earlier 0.042875 and four earlier 0.01500625. Thus a newest-season game gets about **2.86 times** the timing weight of a prior-season game, in addition to the existing coach/team matching factors. This applies to the **median and middle-half pull-clock range**. It does not retune pull probabilities, next-goal or spread outcomes: the pull-probability weighting remains at the validated annual factor 0.75. Scenario prices may change indirectly when a different median clock is selected. Historical descriptive coach ranks remain historical comparisons; select one season to isolate those too.

The chronological sensitivity check selected 0.35 on 2024–25 median-clock error among the tested factors 1, 0.75, 0.5, 0.35 and 0.25. At 10:00, conditional on a subsequent classified pull, mean absolute clock error was 47.05 seconds with the original factor versus 46.76 with 0.35 on the 488 validation pulls; on 455 held-out 2025–26 pulls it was 46.70 versus 46.44 seconds. The gain is small, so stronger recency primarily reflects the requested preference for current tendencies, not a major demonstrated accuracy improvement. The short-horizon pull-probability sensitivity did not consistently favor stronger recency across the two years, which is why that probability weighting stays separate. `validate_recent_pull.py` and `pull_recency_sensitivity.json` reproduce this check; its pull-probability metric averages eligible snapshots equally within each game and is not directly interchangeable with the older headline validation metric.

**Season isolation is the default.** One season gives all games the same recency weight. With no observations, no estimate is issued. Model updates are scheduled on Tuesdays and the matchup schedule refreshes daily.


## Empty dropdowns or calculator startup

Download and extract `NHL_Late_Game_Calculator_Download.zip`, then open the extracted HTML directly in Chrome or Safari with JavaScript enabled. An in-app preview may block scripts. The calculator now keeps controls disabled until initialization completes and displays a startup notice with opening instructions; initialization errors display their message. A normal-browser check verified 32 selectable teams and 68 coach explorer profiles, interaction checks, and mobile layout. A JavaScript-disabled check verified that the instructions remain visible. No change to model probabilities was made for this fix.
