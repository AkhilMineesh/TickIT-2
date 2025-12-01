# FAQ Clustering System

## Overview

The FAQ clustering system provides personalized frequently asked questions (FAQs) to employees in the chat support section based on their past ticket patterns. The system uses K-means clustering to group users with similar issue patterns and generates FAQs specific to each cluster.

## Dynamic Cluster Updates

**Yes, clusters are dynamically updated!** The system automatically updates clusters based on:

1. **New Tickets**: When a user creates new tickets, their cluster is re-evaluated after 7 days
2. **Pattern Changes**: Significant changes in ticket categories or priorities trigger updates
3. **Periodic Refresh**: Full cluster recalculation every 30 days
4. **Automatic Detection**: System detects when user patterns change and updates accordingly

### Update Triggers

- ✅ **New tickets created** (after 7+ days since last update)
- ✅ **20%+ increase in ticket count** (after 7+ days)
- ✅ **15%+ change in category distribution** (after 7+ days)
- ✅ **30+ days since last update** (periodic refresh)
- ✅ **Manual force update** via API

### How It Works

### 1. Feature Extraction
- **User Features Extracted:**
  - Category distribution (which categories of tickets the user creates most)
  - Priority distribution (Very Low, Low, Medium, High, Very High)
  - Common keywords from ticket titles and descriptions
  - Average ticket frequency (tickets per month)

### 2. Clustering Algorithm
- Uses **K-means clustering** to group users with similar ticket patterns
- Default: 5 clusters (configurable)
- Distance calculation based on:
  - Category distribution similarity
  - Priority distribution similarity
  - Keyword overlap (Jaccard similarity)
  - Ticket frequency differences

### 3. FAQ Generation
- Analyzes solved tickets from cluster members
- Identifies common patterns:
  - Most frequent categories
  - Access/permission issues
  - Password/account issues
  - Software installation requests
  - Network/connectivity issues
- Generates FAQs with questions and answers based on resolved tickets

### 4. FAQ Display
- FAQs are displayed in the chat interface above the input field
- Employees can:
  - View FAQs for their cluster
  - Expand/collapse FAQ items
  - Click "Use this question" to insert FAQ into chat input
  - See FAQs based on their past ticket patterns

## Database Schema

### Tables Created

1. **user_clusters**
   - Stores user cluster assignments
   - Fields: `user_id`, `cluster_id`, `features` (JSONB)

2. **cluster_faqs**
   - Stores FAQs generated for each cluster
   - Fields: `cluster_id`, `question`, `answer`, `category`, `frequency`

3. **faq_interactions**
   - Tracks user interactions with FAQs
   - Fields: `faq_id`, `user_id`, `action` (view/expand/use/dismiss)

## Dynamic Update Configuration

### Automatic Updates

The system checks for cluster updates when:
- User accesses FAQs (checks if update needed)
- New tickets are created
- Periodic background jobs run

### Manual Cluster Recalculation

To manually trigger a full cluster recalculation:

```javascript
import { recalculateAllClusters } from '@/lib/clusteringService';

// Recalculate all clusters
const updatedCount = await recalculateAllClusters();
console.log(`Updated ${updatedCount} user clusters`);
```

Or via API endpoint:

```bash
# GET request to recalculate clusters
curl http://your-domain/api/clustering/recalculate
```

### Scheduled Background Jobs

Set up a cron job or scheduled task to run periodic recalculation:

**Weekly Recalculation (Recommended)**:
```bash
# Add to crontab or scheduled tasks
0 2 * * 0 curl -X GET https://your-domain/api/clustering/recalculate
```

**Daily Check** (for faster updates):
```bash
0 3 * * * curl -X GET https://your-domain/api/clustering/recalculate
```

Or use Supabase Edge Functions or Vercel Cron Jobs for serverless execution.

## Setup Instructions

### 1. Run Database Migration

```bash
# Navigate to TickIT directory
cd TickIT

# Run the migration using Supabase CLI or SQL editor
psql -h your-db-host -U your-user -d your-database -f supabase-migrations/create_user_clustering_faqs.sql
```

Or apply via Supabase Dashboard:
1. Go to SQL Editor
2. Copy contents of `supabase-migrations/create_user_clustering_faqs.sql`
3. Run the migration

### 2. Verify Tables

```sql
-- Check if tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('user_clusters', 'cluster_faqs', 'faq_interactions');
```

## Usage

### In Chat Interface

FAQs automatically appear in the chat interface when:
1. User has past tickets to analyze
2. System has assigned user to a cluster
3. FAQs have been generated for that cluster

### Manual Cluster Assignment

To manually trigger cluster assignment for a user:

```javascript
import { getUserCluster } from '@/lib/clusteringService';

const { clusterId } = await getUserCluster(userId, userGlpiId);
```

### Generate FAQs for Cluster

To generate FAQs for a specific cluster:

```javascript
import { generateClusterFAQs } from '@/lib/faqService';

const faqs = await generateClusterFAQs(clusterId, clusterMembers);
```

## Customization

### Adjust Number of Clusters

In `clusteringService.js`:

```javascript
const { clusterId } = await performClustering(userFeatures, allUserFeatures, k = 5);
// Change k to desired number of clusters (default: 5)
```

### Add Custom FAQ Patterns

In `faqService.js`, add new patterns in `generateClusterFAQs()`:

```javascript
// Example: Add hardware-specific FAQs
const hardwareTickets = allTickets.filter(
  (t) => 
    (t.content?.toLowerCase().includes("hardware") || ...) &&
    t.status_label === "Solved"
);

if (hardwareTickets.length >= 2) {
  faqs.push({
    question: "Custom question?",
    answer: "Custom answer...",
    category: "Hardware",
    frequency: hardwareTickets.length,
  });
}
```

## Dynamic Update Behavior

### When Clusters Update Automatically

The system automatically checks and updates clusters when:

1. **User accesses FAQs**: System checks if cluster needs update before returning FAQs
2. **New tickets detected**: After 7+ days with new tickets, cluster is recalculated
3. **Pattern changes**: Significant changes (20%+ ticket increase, 15%+ category shift) trigger updates
4. **Periodic refresh**: After 30 days, clusters are refreshed automatically

### Update Detection Logic

```javascript
// System checks these conditions:
1. Days since last update > 30 → Force update
2. New tickets created AND days > 7 → Update
3. Ticket count change > 20% AND days > 7 → Update
4. Category distribution change > 15% AND days > 7 → Update
```

### FAQ Refresh

When a cluster is updated:
- Old FAQs are automatically invalidated
- New FAQs are generated based on updated cluster patterns
- Users see updated FAQs on next access

## Performance Considerations

1. **Feature Extraction**: Limited to 100 tickets per user
2. **Clustering**: Limited to 200 users for full recalculation, 100 for individual updates
3. **Caching**: Cluster assignments are cached in database with timestamps
4. **Lazy Loading**: FAQs are generated on-demand
5. **Smart Updates**: Only recalculates when patterns actually change

## Future Enhancements

- [ ] ML-based clustering (TensorFlow.js)
- [ ] Real-time cluster updates
- [ ] A/B testing for FAQ effectiveness
- [ ] FAQ feedback loop for improvement
- [ ] Multi-language support
- [ ] Category-specific FAQ templates

## Troubleshooting

### FAQs Not Showing

1. Check if user has tickets:
   ```sql
   SELECT COUNT(*) FROM ticket_details WHERE _users_requester_id = 'user_glpi_id';
   ```

2. Check cluster assignment:
   ```sql
   SELECT * FROM user_clusters WHERE user_id = 'user_id';
   ```

3. Check FAQ generation:
   ```sql
   SELECT * FROM cluster_faqs WHERE cluster_id = (SELECT cluster_id FROM user_clusters WHERE user_id = 'user_id');
   ```

### Cluster Not Assigned

- User needs at least 1 ticket
- System needs other users for comparison
- Check console for errors in `getUserCluster()`

### FAQs Not Relevant

- Review cluster members and their ticket patterns
- Adjust clustering parameters (k value)
- Add more training data (solved tickets)

## API Reference

### `extractUserFeatures(userId, userGlpiId)`
Extracts features from user's past tickets.

### `performClustering(userFeatures, allUserFeatures, k)`
Performs K-means clustering on user features.

### `getUserCluster(userId, userGlpiId)`
Gets or assigns user to a cluster.

### `generateClusterFAQs(clusterId, clusterMembers)`
Generates FAQs based on cluster patterns.

### `getUserFAQs(userId, userGlpiId)`
Gets FAQs for a specific user based on their cluster.

### `trackFAQInteraction(faqId, userId, action)`
Tracks user interactions with FAQs.

