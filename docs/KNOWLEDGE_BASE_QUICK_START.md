# Knowledge Base Quick Start Guide

## 🚀 Getting Started

### Step 1: Run Database Migration

1. Open your Supabase SQL editor
2. Copy and run the contents of: `supabase-migrations/009_create_knowledge_base.sql`
3. Verify tables were created:
   ```sql
   SELECT * FROM knowledge_base_articles LIMIT 1;
   ```

### Step 2: Create Your First Article

1. Navigate to: `/admin/knowledge-base`
2. Click "New Article"
3. Fill in the form:
   - **Title**: "How to Reset Your VPN Connection"
   - **Summary**: "Quick guide to reset your VPN connection"
   - **Content**: 
     ```markdown
     ## Steps
     1. Open your VPN client
     2. Click on Settings
     3. Select "Reset Connection"
     4. Reconnect to VPN
     ```
   - **Category**: Network
   - **Tags**: vpn, network, troubleshooting
   - **Status**: Published
4. Click "Create"

### Step 3: Test in Chat

1. Navigate to: `/chat`
2. Type: "My VPN is not working"
3. You should see KB article suggestions appear!
4. Test the "Yes, this helped" and "No, I still need help" buttons

## 📝 Sample Articles to Create

### 1. VPN Connection Issues
- **Title**: "Troubleshooting VPN Connection Issues"
- **Category**: Network
- **Tags**: vpn, network, connectivity
- **Content**: Step-by-step troubleshooting guide

### 2. Password Reset
- **Title**: "How to Reset Your Password"
- **Category**: Account
- **Tags**: password, account, security
- **Content**: Instructions for password reset

### 3. Email Setup
- **Title**: "Setting Up Outlook Email"
- **Category**: Software
- **Tags**: email, outlook, setup
- **Content**: Email configuration guide

### 4. WiFi Connection
- **Title**: "Connecting to Corporate WiFi"
- **Category**: Network
- **Tags**: wifi, network, connectivity
- **Content**: WiFi connection instructions

### 5. Printer Installation
- **Title**: "Installing Network Printer"
- **Category**: Hardware
- **Tags**: printer, hardware, installation
- **Content**: Printer setup guide

## 🎯 Best Practices

### Writing Effective Articles

1. **Use Clear, Searchable Titles**
   - Users type queries, so include keywords they might use
   - Example: "How to Fix VPN Connection" vs "VPN Guide"

2. **Write Concise Summaries**
   - 1-2 sentences that appear in search results
   - Helps users quickly identify relevance

3. **Structure with Markdown**
   ```markdown
   ## Problem
   Your VPN isn't connecting...

   ## Solution
   1. First step
   2. Second step

   ## Still Not Working?
   Contact IT support at helpdesk@company.com
   ```

4. **Add Relevant Tags**
   - Think of keywords users might search for
   - Add 3-5 tags per article

5. **Use Appropriate Categories**
   - Network, Software, Hardware, Account, Security, General

### Article Status

- **Draft**: Work in progress, not shown in search
- **Published**: Live and searchable by users
- **Archived**: Hidden but kept for reference

## 📊 Monitoring & Analytics

### View Article Statistics

1. Go to `/admin/knowledge-base`
2. See view counts, helpful counts for each article
3. Identify which articles are most useful

### Interpreting Metrics

- **High View Count + High Helpful Count**: Great article!
- **High View Count + Low Helpful Count**: Needs improvement
- **Low View Count**: May need better title/tags for discoverability

## 🔧 Troubleshooting

### Articles Not Appearing in Search

1. **Check Status**: Must be "published"
2. **Check Content**: Query must match article content
3. **Check Relevance**: Default threshold is 40% relevance

### Search Not Working

1. Verify migration ran successfully
2. Check browser console for errors
3. Test API directly: `POST /api/knowledge-base/search`

### Admin UI Not Accessible

1. Verify user has admin role
2. Check `/admin/knowledge-base` route exists
3. Review server logs for errors

## 📈 Next Steps

1. **Create 10-20 Initial Articles** covering common issues
2. **Monitor Search Queries** to identify gaps
3. **Update Articles** based on user feedback
4. **Analyze Analytics** to see what's working

## 💡 Tips

- Start with most common support issues
- Use real user queries to inspire article titles
- Update articles based on feedback
- Archive outdated articles instead of deleting
- Encourage users to use "Yes, this helped" button

## 🎉 You're Ready!

Your Knowledge Base is now live! Users will automatically see relevant articles when they chat, reducing support tickets and improving satisfaction.

