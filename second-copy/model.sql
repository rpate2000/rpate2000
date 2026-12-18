-- A row compares a new submission to its nearest historical vendor invoice.
CREATE OR REPLACE TABLE intake AS
WITH draws AS (
 SELECT i AS id, 1+(i//50000)::INT AS day_id,
  1+floor(40000*pow(random(),2))::INT vendor_id,
  random() AS route, random() AS shock, random() AS ref_draw,
  random() AS amt_draw, random() AS age_draw, random() AS po_draw,
  round(exp(6+random()*6))::BIGINT AS rupees
 FROM range(6000000) t(i)
), labels AS (
 SELECT *, CASE WHEN route<.45 THEN 'Portal' WHEN route<.8 THEN 'Email' ELSE 'EDI' END channel,
 shock < CASE WHEN route<.45 THEN .002 WHEN route<.8 THEN .006 ELSE .001 END AS duplicate
 FROM draws
)
SELECT id,day_id,vendor_id,channel,rupees,duplicate,
 CASE WHEN ref_draw < IF(duplicate,.57,.0006) THEN 50
      WHEN ref_draw < IF(duplicate,.91,.009) THEN 30 ELSE 0 END AS reference_points,
 amt_draw < IF(duplicate,.96,.06) AS amount_match,
 po_draw < IF(duplicate,.76,.14) AS order_match,
 floor(age_draw*IF(duplicate,24,90))::INT AS lag_days
FROM labels;

CREATE OR REPLACE VIEW scored AS
SELECT *, reference_points + 25*amount_match::INT + 15*order_match::INT
 + 10*(lag_days<=7)::INT AS score FROM intake;

-- Labels never enter ranking. Full queue and dedicated channel queues are alternatives.
CREATE OR REPLACE TABLE queue AS
WITH candidates AS (
 SELECT *, channel AS scope FROM scored WHERE score>=40
 UNION ALL
 SELECT *, 'All' AS scope FROM scored WHERE score>=40
)
SELECT *, row_number() OVER(PARTITION BY scope,day_id ORDER BY score DESC,rupees DESC,id) AS position
FROM candidates;
