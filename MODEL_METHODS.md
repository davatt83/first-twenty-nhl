# First Twenty v2 — methodology and limitations

**Market:** NHL first-period combined goals **Over 1.5** in a scheduled regular-season game. Predictions concern the full first period **before puck drop**. They are not live-betting probabilities.

**Loading default:** 2026–27 only on all tabs. Previous-season and combined modes are optional. The Data & methods tab presents current-season coverage first and keeps historical reference data in a collapsed section.

## 1. Data and venue controls

- 2025–26 has **1,312 reconciled individual first-period game records** (41 games per venue for each team), cross-checked against all venue goals-for and goals-against totals. Actual historical Over 1.5 rates are calculated from those games.
- 2026–27 initially embeds 140 completed first periods (September 29–October 19, 2026), and a scheduled 4 a.m. Toronto runner checks official NHL game scores/period totals. See the model's displayed through-date and counts; this number is not live unless the scheduled job succeeds.
- The historical collector completed 1,312 reconciled first-period game results; it continues to enforce 41/41 venue and goals-for/against totals for any correction.
- Venue inputs matter. A home team's **home** GF/GA is compared with the visiting team's **away** GF/GA.

## 2. Original reference model — explicitly preserved

For the selected season's venue rates `hGF`, `hGA`, `aGF`, `aGA`:

```
original_home_goals = (hGF + aGA)/2
original_away_goals = (aGF + hGA)/2
lambda_original = original_home_goals + original_away_goals
p_original = 1 - exp(-lambda_original) * (1 + lambda_original)
```

This is an arithmetic-average goal-rate Poisson model. Its simplicity is useful as a benchmark, but the first-period Poisson assumption is not established as perfect.

## 3. Opponent-sensitive scoring estimate

Let `L_home` and `L_away` denote league-wide mean home and away first-period goals for the reference season. First shrink each offense or defense rate toward the corresponding league goal mean using **12 pseudo-games**. Then:

```
matchup_home_goals = shrunk_home_offense * shrunk_away_defense / L_home
matchup_away_goals = shrunk_away_offense * shrunk_home_defense / L_away
```

This multiplicative rate-ratio matchup model can differ from a straight average when a high-output attack faces a particularly vulnerable defense. The matchup Poisson estimate uses **40% original goals and 60% adjusted matchup goals**, with the result again converted by `P(>=2)=1-exp(-lambda)*(1+lambda)`.

## 4. Actual Over 1.5 evidence — modest influence by design

Each verified individual game has an observed outcome: **1** if combined 1P goals >= 2, otherwise **0**. For each team, compute the differences between observed outcomes and the expected hit probability for the venue. Home-venue games get weight **1**, and the other venue contributes at **0.35**. Within combined-season mode, verified 2026–27 outcomes get **2.5x** the 2025–26 weight. Without verified historical game outcomes, no historical hit-rate contribution is made.

For each selected team's venue-residual, shrink the weighted error sum by **12 pseudo-games**. Average the home and away residuals, multiply by **0.65**, and apply that correction to the matchup Poisson probability to form a more aggressive experimental estimate. Finally:

```
final_probability = 0.70 * original_probability
                  + 0.30 * experimental_adjusted_probability
```

The blend is retained as an experimental comparator, not the headline prediction. With the full 2025–26 observed results included, the exploratory 2026–27 walk-forward test did not establish a predictive improvement over the original Poisson estimate. These weights are research assumptions, not established optimal parameters.

**2026–27 only:** previous-season *team* records are excluded. Its GF/GA rates include an explicit prior of eight neutral (0.85 goals for, 0.85 against) pseudo-games per venue, so a short season never pretends a team's first two matches are conclusive. The neutral prior is an assumption; last-season team-specific results are excluded.

**Combined:** 2025–26 venue totals plus 2.5 times 2026–27 venue totals, divided by 41 plus 2.5 times current venue game count.

## 5. No-vig fair American odds and sportsbook comparison

At predicted probability `p`:

```
if p >= 0.5: American fair odds = -100*p/(1-p)
if p <  0.5: American fair odds = +100*(1-p)/p
```

The app compares the offered sportsbook odds by converting them into decimal odds `d`; estimated profit on $100 at risk is `100 * [p*(d-1)-(1-p)]`. Positive *model-implied* EV does not demonstrate profit or an identified bookmaker inefficiency.

## 6. Walk-forward evidence, not performance marketing

The Validation tab scores every embedded 2026–27 game in chronological game-day order. Its default prediction inputs are only *2026–27 games played on earlier dates*, with the existing fixed neutral scoring prior for opening-day and small samples. Previous-season team aggregates and individual game results are excluded in this mode. The selector also offers explicit combined-season or prior-season prediction inputs; every mode continues to evaluate the same 2026–27 games without future-game or same-day leakage. The historical research script explicitly retains combined mode, so its published methodology and earlier results are not changed by this loading default.

**Historical combined-input research through October 19, 2026, 140 games:**

| Forecast | Mean Brier score (lower better) |
|---|---:|
| Original arithmetic Poisson | 0.24706 |
| Adjusted matchup | 0.24780 |
| Conservative balanced hybrid, full historical outcomes | 0.24720 |

That earlier ~0.0002 advantage disappeared when the complete 2025–26 observed-hit-rate evidence was added. Under the full history, Brier scores were baseline 0.24706, adjusted matchup 0.24780, balanced hybrid 0.24720 on the 140 current-season games. A day-block bootstrap of hybrid improvement yielded [-0.00121, 0.00105], including zero. **These games influenced the research and are not a clean independent final holdout**; no recorded sportsbook closing odds were tested. Calibration and profitability remain unverified. The validation tab recalculates its metrics as actual data is added. It also compares the observed number of 0-goal, 1-goal, and 2-plus-goal periods with the game-by-game Poisson expectations and displays the goal variance-to-mean ratio. These checks are descriptive; the limited sample does not settle the distributional question.

## 7. Operational safeguards

- Current-season collection defers publication when unfinished games are the sole blocker. Unavailable sources, conflicting scores and other verification failures still fail; incomplete data is never published as complete.
- Historic backfill accepts complete verified game days into a provisional archive and waits until **all** 1,312 games pass reconciliation before using previous-season actual hit rates.
- Publishing rebuilds the HTML with games embedded and runs code/fixture tests; the previous hosted version is retained on a failed primary refresh.
- The website is a public GitHub Pages app; a file downloaded to a laptop does **not** update itself.

**Primary pricing rule (as of the 2025–26 backfill):** use the original Poisson reference probability for the main fair-odds calculation until the adjusted alternatives outperform it on a separate, genuinely prospective holdout. The experimental hybrid remains displayed for research. Full 2025–26 historical results and reproducible distribution testing are documented in [RESEARCH_2025_26.md](RESEARCH_2025_26.md).

**Future work:** a true separate-season holdout, scoring-goal distribution checks, scoring-state/penalty effects, baseline book line comparison, and temporal calibration as more games accrue. Adding parameters without those tests risks overfitting.

## 8. First-period Over 1.5 heat index

Heat is the share of verified team games in which the two teams scored at least two goals in the first period. Daily matchups and Matchup show the last 10 games across venues. The Heat index tab can use 5, 10, 15, 20 or every game from a chosen date, including that date. A home or away filter applies before counting games. All views of heat use the 2026–27 regular season and exclude the cutoff day and later results. The default cutoff is today's date in Toronto. A link from the daily board uses the selected matchup date.

Change is the recent rate minus the rate in all earlier qualifying games, in percentage points. The samples never overlap. A missing comparison stays blank. The current hit or miss streak may extend beyond the chosen stretch. The sequence runs oldest to newest and shows at most the last 20 results. Rates use the entire selected sample. Orange highlights rates of 70% or higher and blue highlights rates of 40% or lower once there are at least five games. Smaller samples carry a dagger and cannot lead the summary cards.

For a possible change in lineup, select a team, choose the first game after the change and optionally filter by its confirmed starting goalie. The dates stay fixed so you can compare his starts with earlier starts and with the other starters over the same recent stretch. The NHL final boxscore must identify the starter for each side. Unknown starters count in team results only. Goals scored and allowed are per team first period, including any relief appearances. A start alone cannot determine health or explain the trend. This descriptive index leaves the probability model and fair odds unchanged.

## 9. Starting-goalie scenarios for the first period

The Matchup tab uses the selected schedule date as an exclusive cutoff, the same as the board. The user can choose one or both goalies from verified earlier starts. A list of previous starters does not confirm today's lineup. A selected player is identified by NHL ID across teams. A goalie with no usable shot record, an unknown starter or a defending club without comparable shots leaves the reference projection unchanged for the opposing attack.

For each team, the starting point is the arithmetic average of its venue scoring rate and its opponent’s venue goals-allowed rate. Each rate includes the same eight neutral games at 0.85 goals as the 2026–27 reference. The display also shows actual venue scoring per game without this smoothing.

For each starter, use only first-period shots on goal and goals credited against that player in his starts. Check the date, teams and game ID against official final play-by-play and reconcile both first-period scores. Exclude relief and empty-net events from individual stats. Missing or ambiguous records remain unavailable and can be filled on the next refresh. Counts of goals allowed by a team and its starter can legitimately differ.

Let q be the league goal rate per shot against starters. The estimate for goalie i is (goals allowed + 200 × q) / (shots faced + 200). The defending club's usual goalie rate is the weighted mean of these estimates, weighted by each goalie's share of first-period shots faced for this club at the relevant venue type. Estimated workload equals (club venue shots against starters + 8 × league shots per start) / (covered venue starts + 8). Add half the workload times the difference between the selected and usual goalie rates to the opponent's baseline, bounded below at zero. The half reflects the defensive half of the original model. The 200-shot prior is a conservative modeling assumption. The raw save rates are descriptive and reflect shot difficulty as well as goaltending.

The two projected goal means give separate Poisson probabilities for each team's scoring and the three likeliest joint scores. The Over 1.5 probability uses their sum. Above and below average labels reflect a difference of at least 10% from league-wide mean goals for that home or away role. The grade needs at least five venue games for both teams and 32 league games. The price and EV tools continue to use the reference.

The validation tab replays games in date order using actual starter IDs as hypothetical advance inputs. Game outcomes, league averages, player histories, workload and team results all use strictly earlier dates for prediction. The comparison reports per-team mean absolute error for goals and Brier score for Over 1.5 on identical games, including a separate subset with usable goalie and club data on both sides. This measures historical performance with correct lineup identities assumed. It does not establish advance availability of these lineups or a betting advantage.
