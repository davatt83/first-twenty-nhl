# Live model refinements

Load `refinements.js?v=9` immediately before `matchups.js?v=fast-2`. Keep `own-net.js?v=4` and rankings.js?v=4. Use window.bindStatsSeason to synchronize every table with the selected season, which defaults to the latest verified season. Use one set of live prices from the five-factor model. Keep the separate research calculations offline.

## Combined goalie pull rankings

Keep median time, first-pull game count, pull percentage and pulls out of known opportunities visible together under all three deficits in #timingTable. Preserve both direct links. The #pull-times link initially ranks by down-one median. The #pull-rates link initially ranks by down-one rate. Each deficit has independent Median and Pull % sort buttons. Preserve the stacked phone layout, the wide paired layout and separate sample sizes. A missing value in one measure must leave the other visible, including 0%.

Compute each rate from the same and known counts in model.pullHistory for each team, season and deficit. Exclude unclear decisions. Pool the counts for the NHL and combined seasons. Apply the minimum to the active stat and deficit. Run python test_pull_rates.py PUBLIC_APP and repeat with the published URL to check both stats together against game records, sorting, filters and price stability.

## First-pull timing table

Preserve the #pull-times link, #timingTable, season sync, and sample filter. The source build embeds a compact table that also works offline. After rebuilding the own-net files, copy both ranking JSONs and both CSVs to public_app before the final build_app.py run. build_pull_times.py checks unique games, first pulls against screened episodes, eligible exposure, medians and counts. Run python test_pull_times.py PUBLIC_APP before release and repeat with the published URL. Check the timing cutoff against own-net-rankings.json. Keep the previous timing date if refreshed rankings are unavailable.

## Live screen

Preserve the combined game and score panel, clock selector and ±30-second buttons, +1 controls, simultaneous Regulation and Game total price tabs, single odds format, sample counts and collapsed analysis panels. Keep pull-times first under rankingsPanel, followed by the other ranking tables inside rankingContent and keep the shared season selector in advancedInputs. Do not restore a second price or estimated return.

## Regulation and team records

Preserve the away and home score fields. Infer the trailing team and venue from the score. Default to Regulation spread on a new matchup. Recalculate both lines on a score change. Keep manual overrides on clock changes and retain the Game total and Next goal tabs. Rebuild with build_app.py so the embedded gameDates and pullEvents stay aligned with the screened states and tactical episodes. Keep the two distinct opportunity samples and exclude unknown labels from each pull denominator. Use the individual regulation scores and goals at the clock to derive additional goals, never a product of team probabilities. See GUIDE.md for the full definitions. Run node test_markets.js and python test_pre_pull.py PUBLIC_APP DATA_THROUGH in the source package on each rebuild. Also preserve the versioned own-net and rankings loaders.

## Evidence

The live panel reads the engine's exact scenario sample and effective sample size. Use r.observations for the final market weight of each game. Unknown pull labels remain in market settlement only. Keep the before-goal forecast, trailing team record and empty-net time in Results by pull timing. Retain the original raw game counts. Display one estimate and return per outcome using the same distribution in the export.

## Five-factor model and replay

Build with build_app.py. It calls build_match_paths.py and build_pull_spans.py and runs replay_five.js. Require pricingVersion five-v2, matchPaths, pullSpans and aligned dated coaches. Keep five_validation.json aligned to the game cutoff and retain the weekly and daily replay using only earlier dates. Preserve the frozen December 20, 2026 forward comparison in five_v1_monitor.json using engine_five_v1.js. The five-v2 forward window begins December 28, 2026. Group historical observations by the first scorer after the selected clock. Never condition a live estimate on a future scorer in the game being predicted. Keep the live input limited to the pre-pull clock, margin and matchup. Retain the direct, closer, wider, restored and no-pull categories, plus separate unclear outcomes. The two history columns and the price breakdown use the same categories. Keep ranked pull rates based on the actual pull margin. Run node test_sequences.js and node test_route_ui.js. Rebuild sequence_validation.json with replay_sequence.js for the weekly v1 versus v2 comparison. Run python test_pull_spans.py, node test_five.js, node test_replay_five.js five_validation.json and the market and browser tests. Pass the historical raw directory to test_pull_spans.py to repeat the 2025–26 source check. See GUIDE.md for weighting rules and limitations.

## Next minute

The clock comparison re-evaluates the same query at now, +30 and +60 seconds, holding all other inputs fixed. It shows regulation next-goal outcomes and the distinct at-least-one leading-team empty-net-goal event. It does not extrapolate below 30 seconds, reuse the current probability or interpret the scenarios as the effect of waiting. Unsupported situations and no-data snapshots are not priced.

## Strategy and execution

The selected trailing team's first screened pull median matches the chosen deficit and season. Scoring and conceding rates use all eligible own-net exposure for the selected season view, with explicit goals, episodes and minutes. Exposure divided by conceded goals is not an expected waiting time. Existing ranking detail remains available for all teams.

## Opponent adjustment

Run `python build_refinements.py RANKING_DIR` after validated defender and own-net ranking builds. Inputs: `empty-net-exposures.csv` and `empty-net-rankings.json`; output: `opponent-adjusted.json`. Run `python test_refinements.py` in the output directory containing both original ranking JSON files and these scripts.

For each focal team, exclude every row involving that team as the rated side from opponent-factor estimation. Within each season, estimate each opponent's goals-for and goals-against multipliers relative to its situation mix. Both its situation rates and league prior come from the remaining rows. Add 1200 seconds at the remaining league rate to numerator and denominator. Multiply the focal team's original situation-matched expected GF/GA by those factors. Retain the original index formula and 1200-second final shrinkage. The own-net view mirrors the exposure rows first. Priors are fixed, untuned choices. Baseline columns exactly reproduce existing indexes.

Validate temporally: fit indexes using 2025–26 only; compare with 2026–27 situation-adjusted net goals per two minutes, among teams with at least 300 seconds in each period. Show exposure-weighted MSE and Spearman rank correlation. Future observations do not enter the training index. The test is a single season transition with small samples and no significance analysis. The current adjustment does not consistently improve performance and must remain experimental, separate from live odds. Do not equate it with a causal strength estimate or betting edge.

On refresh failure retain the last verified adjustment and its own cutoff. Never advance its date merely because the model or schedule updated. Fetch current repository scripts and preserve all panels during rebuilds.

## Archived offline comparison

Keep one price for each outcome in the calculator and export. The earlier sequence-v1 comparison remains offline. In the source package, build_app.py calls build_match_paths.py to refresh current-season paths from the archived Parquet feeds, then runs compare_prices.js with Node. Python needs NumPy, pandas and a Parquet reader such as DuckDB or PyArrow. The historical 2025–26 game paths are cached in match_paths_2025.json. Regenerate them only when the verified historical feeds or screening rules change, using python build_match_paths.py HISTORICAL_RAW with the directory of 2025–26 play-by-play, roster and shift files.

Validate both seasonal and combined views with node test_matchup.js and the existing tests. Verify that matchup_validation.json and the calculator cover the same date as model.json. The daily and Tuesday replays use dated coaches and prior games only. Preserve the December 20, 2026 forward sample and fixed rules. Treat any later model revision as a new comparison. Never silently promote the comparison or use a descriptive ranking as a live odds multiplier.
