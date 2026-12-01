# CampusSaver

Browser dashboard to track hostel electricity and water use, flag spikes, and suggest savings. Supports SDG 7, 12, 6 and 13.

Team WattDrop | Bennett University, 2026CSAE102 Technology and Sustainability

## Run
Open `index.html` in any browser. No install needed. Sample data loads first; click **Clear all data** and add real readings (or **Import CSV** with columns `block,month,kwh,water`).

## Test
```
node tests/test_analytics.js
```

## Structure
- `index.html`, `style.css`, `app.js`: the dashboard
- `data/sample_data.csv`: sample CSV (illustrative only, not real measurements)
- `tests/test_analytics.js`: ten unit tests for the analytics and CSV functions

## Deploy (optional live link)
Push to GitHub, then Settings > Pages > deploy from the `main` branch.

## Team
| Name | Enrollment No. | Role |
|---|---|---|
| Saksham Arora | S26CSEU3409 | Team Leader |
| Rudraksh Singh | S26CSEU3402 | Team Member |
| Garv Rawat | S26CSEU3413 | Team Member |
| Sakshi Yadav | S26CSEU3401 | Team Member |

Faculty Coordinator: Mr. Saurabh Mittal
