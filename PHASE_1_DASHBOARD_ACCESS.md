# Phase 1 Dashboard Access Guide

## How to Access Phase 1 Dashboards

### 1. CSAT Dashboard

**URL:** `/dashboard/csat`

**Access:**

- Navigate to: `http://localhost:3000/dashboard/csat`
- Or click "CSAT Dashboard" in the sidebar under "Documents" section

**Features:**

- Average Rating (1-5 stars)
- NPS Score (Net Promoter Score)
- Total Responses & Response Rate
- Rating Distribution Chart (Doughnut)
- Sentiment Analysis Chart (Bar)
- Date range filter (7, 30, 90, 365 days)

**What it shows:**

- Customer satisfaction metrics
- Survey response rates
- Sentiment breakdown (positive/neutral/negative)
- Rating distribution across all surveys

---

### 2. Predictive Analytics Dashboard

**URL:** `/dashboard/predictive`

**Access:**

- Navigate to: `http://localhost:3000/dashboard/predictive`
- Or click "Predictive Analytics" in the sidebar under "Documents" section

**Features:**

- Average Daily Ticket Volume (forecast)
- Peak Daily Volume
- Recommended Staffing Levels
- Peak Staff Needed
- Historical vs Forecast Chart (Line chart)
- Seasonal Patterns:
  - Day of Week Pattern
  - Hour of Day Pattern
- Forecast confidence percentage

**What it shows:**

- Predicted ticket volume for next 7/14/30 days
- Historical trends vs future predictions
- Optimal staffing recommendations
- Time-based patterns (when tickets spike)

---

### 3. Resolution Assistant

**Location:** Integrated into Ticket Detail View

**Access:**

- Open any ticket detail page
- Look for "Resolution Assistant" section (appears before conversation section)
- Click "Get Suggestions" button

**Features:**

- AI-generated resolution steps
- Similar resolved tickets
- Resolution templates
- Estimated resolution time

**Note:** Only visible for tickets that are NOT resolved/closed

---

## Navigation

### Via Sidebar

1. Open the dashboard (any page with sidebar)
2. Scroll to "Documents" section in sidebar
3. Click on:
   - **CSAT Dashboard** → `/dashboard/csat`
   - **Predictive Analytics** → `/dashboard/predictive`

### Direct URLs

- CSAT: `http://localhost:3000/dashboard/csat`
- Predictive: `http://localhost:3000/dashboard/predictive`

---

## Quick Access Tips

1. **Bookmark the URLs** for quick access
2. **Use the sidebar** - dashboards are listed under "Documents"
3. **Resolution Assistant** is always available in ticket detail views

---

## Requirements

- **CSAT Dashboard**: Requires CSAT survey data (surveys sent and responses received)
- **Predictive Dashboard**: Requires historical ticket data (at least 30 days recommended)
- **Resolution Assistant**: Requires resolved tickets with resolution summaries

---

## Troubleshooting

### "No Data Available" Messages

**CSAT Dashboard:**

- Ensure tickets have been resolved
- Check if CSAT surveys were sent (check email service configuration)
- Verify survey responses were submitted

**Predictive Dashboard:**

- Need at least some historical ticket data
- More data = better forecasts
- Check if tickets have `created_at` timestamps

**Resolution Assistant:**

- Need resolved tickets in `ticket_resolution_summaries` table
- Ensure resolution summaries have `resolution_steps` populated

### Dashboard Not Loading

1. Check browser console for errors
2. Verify API endpoints are accessible:
   - `/api/csat/metrics`
   - `/api/analytics/forecast`
3. Check network tab for failed requests

---

## Next Steps

After viewing dashboards:

1. Test CSAT survey flow (resolve a ticket → check email → submit survey)
2. Check predictive forecast accuracy over time
3. Use Resolution Assistant on active tickets
