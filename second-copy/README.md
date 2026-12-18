# Second Copy
## How many duplicate invoices can a team catch with 200 reviews per day?
[Download the interactive demo](./index.html) and open it in a browser. It runs offline without Python. Use the queue selector, score and daily limit controls to compare outcomes.



[Interactive notebook](SecondCopy.ipynb) · Open in Jupyter with ipywidgets and run both cells. The notebook embeds the aggregate data from this release. Set the score to 75 and daily limit to 200 to reset the comparison.

![Duplicate detection by false flags at nine score cutoffs](comparison.png)

Run `python review.py --score 65 --limit 200 --channel All` with Python 3.10+ for a policy comparison. Try Email, Portal or EDI for a dedicated queue. Change the limit from 0 to 500 in increments of 25 and the cutoff from 40 to 100 in steps of 5.

### Decision

Test a **65-point cutoff** in a shadow queue before changing any real process. With 200 slots per day, this catches 3,913 more duplicates than a cutoff of 75 for 1,004 additional false flags across 120 simulated days. Lowering the cutoff another five points buys only 24 more catches for 255 additional false flags. The right tradeoff depends on review costs and the cost of a miss.

| Minimum score | Reviews | Duplicates caught | False flags | Recall | Precision |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 75 | 12,351 | 12,092 | 259 | 63.5% | 97.9% |
| 65 | 17,268 | 16,005 | 1,263 | 84.0% | 92.7% |
| 60 | 17,547 | 16,029 | 1,518 | 84.1% | 91.3% |

### Method and assumptions

The DuckDB table `intake` contains six million synthetic submissions, 50,000 per day over 120 days. Each unique id represents one submission compared to a historical invoice from the same vendor. The simulation generates comparison features directly. It does not perform record linkage. Vendor IDs are skewed toward frequent suppliers. Amounts are rounded log-uniform INR values. Portal, Email and EDI account for approximately 45%, 35% and 20% of traffic, with assumed duplicate probabilities of 0.2%, 0.6% and 0.1%. The 19,051 positive labels are withheld from ranking.

Score each submission using reference agreement (50 exact, 30 close, 0 different), amount match (25), purchase order match (15) and lag at most seven days (10). Order eligible cases by descending score then descending rupees then ascending id. Apply the daily limit without carryover. Each channel view assigns the entire limit to that channel. Never add channel results to the pooled queue. Count reviewed positives as caught, other reviews as false flags and unreviewed positives as missed. Recall divides catches by true duplicates, precision by reviews. Caught invoice value measures exposure, not realized savings.

Signals are independently sampled conditional on truth, so a score is not a calibrated probability. Reviewers are assumed perfect. Validate on representative adjudicated outcomes, including a sample below cutoff, before relying on these estimates.

### Reproduce and audit

1. From this directory run `python -m pip install -r requirements.txt` then `python build.py`. Use a new working directory for a fresh database. This recreates local tables and outputs with seed 0.181226 and a single thread.
2. Inspect `model.sql` for the full schema and generator. The local audit.duckdb includes intake, scored and queue. Only score and rank aggregates plus denominators go into summary.json. Each row contains the inclusive upper rank of a 25-place bucket, score, review count, true positives and true-positive rupees.
3. Run `python verify.py`. Independent Python slicing of sorted submissions matched all 1,092 combinations across four scopes, 13 cutoffs and 21 limits. The build also verifies unique IDs, row count, day range, positive amounts and a direct SQL check at 60 points and 200 reviews. Two builds produced identical aggregate SHA-256 b6d48e6f190c21a3ac4b0f60dad3e5b112e54e2725eabb1f6fc8505e0b3ae3cc.

Run `python chart.py` with Matplotlib for the static exhibit. The notebook uses native Jupyter controls. The full model runs locally and uses no external data or services.
