<picture>
  <img src="./operations-terminal.svg" alt="Rydham Patel’s Operations Terminal: follow the money, trace the exception, and show the evidence." width="100%">
</picture>

# Rydham Patel

**Operations Analyst · Payments, Capital Markets & Business Intelligence**

I investigate payment and settlement exceptions, build controls that can be checked, and turn operational data into decisions teams can act on. My work spans SWIFT payments, nostro/vostro reconciliation, securities settlement, KYC, reporting automation and UAT.

[Portfolio](https://rydham-patel-portfolio.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/rydham-patel92/) · [Email](mailto:rydhampatel92@gmail.com) · [GitHub activity](https://github.com/rpate2000#contribution-graph)

## 01 / Play the Operations Arcade

[![Open the Operations Arcade with two playable games](./arcade-signal.svg)](https://rpate2000.github.io/rpate2000/)

[**Trace the Payment**](https://rpate2000.github.io/rpate2000/) · [**Metric Detective**](https://rpate2000.github.io/rpate2000/#metric)

Two scored three-round games: reconcile a payment trail or catch mistakes in a dashboard. No sign-in. Prefer to stay on GitHub? Try the quick case below.

### 01 / Run a case

**A cross-border payment was instructed for USD 4,000. The beneficiary received USD 3,985.** The available records explain USD 9 in deductions. Another USD 6 is not attributed to any party.

<details>
<summary><strong>A · Treat the fee instruction as proof of the full deduction</strong></summary>

**Not enough evidence.** The fee instruction describes who is intended to bear certain charges. It does not prove which charges were applied, by whom, or when.
</details>

<details>
<summary><strong>B · Close the case after recording the USD 9</strong></summary>

**Premature closure.** The beneficiary received USD 15 less than the sent amount. Recording USD 9 leaves a USD 6 difference that the available records do not explain.
</details>

<details>
<summary><strong>C · Document the USD 9 and investigate the remaining USD 6</strong></summary>

**Best next step.** Record the evidenced deductions separately from the unexplained remainder. Request transaction-linked records to establish who made the remaining deduction before assigning responsibility. [Open case CT-077 in the SWIFT Charge Transparency Studio](https://rpate2000.github.io/swift-charge-transparency/).
</details>

## 02 / Open a workbench

| Decision to make | Live workbench | Implementation |
| :--- | :--- | :--- |
| Which cross-border charges are evidenced? | [SWIFT Charge Transparency](https://rpate2000.github.io/swift-charge-transparency/) | [Python and SQL charge audit](https://github.com/rpate2000/swift-charge-transparency) |
| Did payment data survive the format conversion? | [ISO 20022 MX Field Lineage](https://rpate2000.github.io/mx-field-lineage/) | [Field mappings, XML excerpts and tests](https://github.com/rpate2000/mx-field-lineage) |
| Did a checkout rollback restore service? | [Payment Acceptance Incident](https://rpate2000.github.io/payment-acceptance-incident-lab/) | [SQL, Excel controls and UAT](https://github.com/rpate2000/payment-acceptance-incident-lab) |
| What should the desk fix before cutoff? | [Settlement Cutoff](https://rpate2000.github.io/settlement-cutoff-lab/) | [Replay model, workbook and memo](https://github.com/rpate2000/settlement-cutoff-lab) |
| Can we prove why a bond joined the index? | [Index Constitution](https://rpate2000.github.io/fixed-income-workstation/) | [1.5M synthetic marks and 69,000 eligibility decisions](https://github.com/rpate2000/fixed-income-workstation) |
| Why is a bank credit short? | [Payment Reconciliation](https://rpate2000.github.io/payment-reconciliation-lab/) | [SQL, Python and audit data](https://github.com/rpate2000/payment-reconciliation-lab) |
| Which KYC cases need escalation? | [KYC Onboarding Control Tower](https://kyc-onboarding-control-tower-rp.guidingporcupine32.chatgpt.site/) | [Control logic and methodology](https://github.com/rpate2000/kyc-onboarding-control-tower) |
| Which accounts should we review with limited capacity? | [Risk Lens](https://rpate2000.github.io/risk-lens-credit-analytics/) | [Backtest, calibration and policy trade-offs](https://github.com/rpate2000/risk-lens-credit-analytics) |

<details>
<summary><strong>Open the Power BI practice project</strong></summary>

[Market & Portfolio Analytics](https://github.com/rpate2000/Bloomberg-Terminal-Analytics-Project) covers market trends, portfolio P&L, sector exposure and macro data. It includes SQL, DAX and Power BI build guidance. It is not a Bloomberg integration.
</details>

*The workbenches use synthetic data. Their results are portfolio demonstrations, not employer results or live recommendations.*

## 03 / Read the career log

```text
*  2026–present  SB Srivastava Brothers   KYC, portfolio controls & reporting
*  2024–2025     BMO Capital Markets     SWIFT, settlements & reconciliation
*  2023–2024     Concentrix / OnStar      BI dashboards & workforce analytics
*  2022–2023     Walmart Canada          Business analysis, UAT & reporting
```

<details>
<summary><strong>Inspect the toolkit</strong></summary>

- **Payments and capital markets:** SWIFT MT/MX, ISO 20022, cash breaks, settlement fails, corporate actions, CDS and DTC.
- **Analytics and automation:** Excel, VBA, Power Query, Power BI and Tableau. SQL and Python are used in the case-study pipelines.
- **Business analysis:** Requirements, evidence gathering, issue triage, SOPs, controls, UAT and stakeholder handoffs.
</details>

## 04 / Repository activity

These badges show the latest commit dates for three public projects. GitHub’s own calendar below is the source for contribution totals.

[![SWIFT Charge Transparency last commit](https://img.shields.io/github/last-commit/rpate2000/swift-charge-transparency?label=SWIFT%20studio&color=126b59)](https://github.com/rpate2000/swift-charge-transparency/commits/main/)
[![MX Field Lineage last commit](https://img.shields.io/github/last-commit/rpate2000/mx-field-lineage?label=MX%20lineage&color=126b59)](https://github.com/rpate2000/mx-field-lineage/commits/main/)
[![Fixed Income Workstation last commit](https://img.shields.io/github/last-commit/rpate2000/fixed-income-workstation?label=Index%20lab&color=126b59)](https://github.com/rpate2000/fixed-income-workstation/commits/main/)
