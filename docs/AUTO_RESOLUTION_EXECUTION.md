# AI Auto-Resolution with Action Execution

## Overview

The AI auto-resolution system now **actually performs actions** instead of just providing instructions. When a basic task is detected (like password reset), the AI will:

1. **Analyze** the ticket to determine what action is needed
2. **Execute** the action automatically (reset password, unlock account, etc.)
3. **Update** the ticket with execution results
4. **Resolve** the ticket automatically

## How It Works

### Flow Diagram

```
Ticket Created
    ↓
AI Analyzes Ticket
    ↓
Is it a basic task? (password reset, account unlock, etc.)
    ↓ YES
AI Determines Specific Action
    ↓
Action Executor Executes Action
    ↓
Action Successful?
    ↓ YES
Ticket Auto-Resolved with Execution Details
```

### Example: Password Reset

1. **User creates ticket**: "I forgot my password, please reset it for john.doe@company.com"

2. **AI Analysis**:

   - Detects: "password reset" pattern
   - Extracts: username/email = "john.doe@company.com"
   - Determines: Action = `password_reset`
   - Confidence: 95%

3. **Action Execution**:

   - Finds user in database
   - Generates secure random password
   - Updates password in database
   - (Optional) Resets password in Active Directory/LDAP
   - (Optional) Sends password via email/SMS

4. **Ticket Resolution**:
   - Status: "Solved"
   - `issue_description`: "Password reset requested for john.doe@company.com"
   - `troubleshooting_attempted`: "Automated password reset executed"
   - `system_details`: "Password reset via TickIT auto-resolution system"
   - Resolution notes: "Password reset completed automatically. New password sent to user."

## Supported Actions

### 1. Password Reset (`password_reset`)

- **What it does**: Resets user password in database
- **Requirements**: Username or email
- **Current Implementation**:
  - Updates password in `users` table
  - Generates secure random password
- **TODO for Production**:
  - Hash password properly (bcrypt/argon2)
  - Integrate with Active Directory/LDAP
  - Send password via secure email/SMS
  - Force password change on first login

### 2. Account Unlock (`account_unlock`)

- **What it does**: Unlocks locked user account
- **Requirements**: Username or email
- **Current Implementation**:
  - Logs unlock action
- **TODO for Production**:
  - Integrate with Active Directory/LDAP
  - Update account status in database
  - Send unlock notification

### 3. Permission Grant (`permission_grant`)

- **What it does**: Grants specific permission/access
- **Requirements**: Username/email, resource/permission name
- **Current Implementation**:
  - Logs permission grant
- **TODO for Production**:
  - Integrate with permission management system
  - Add user to AD groups
  - Update application permissions
  - Send access notification

### 4. Access Request (`access_request`)

- **What it does**: Processes standard access requests
- **Requirements**: Username/email, resource/application
- **Current Implementation**:
  - Similar to permission_grant
- **TODO for Production**:
  - Integrate with access management system
  - Automated approval workflow

## Configuration

### Environment Variables

No additional environment variables needed - uses existing:

- `OPENAI_API_KEY` - For AI analysis
- `NEXT_PUBLIC_SUPABASE_URL` - Database connection
- `SUPABASE_SERVICE_ROLE_KEY` - Database access

### Active Directory/LDAP Integration (TODO)

To integrate with Active Directory or LDAP, you'll need to:

1. **Install LDAP client library**:

   ```bash
   npm install ldapjs
   # or
   npm install activedirectory
   ```

2. **Add environment variables**:

   ```env
   LDAP_URL=ldap://your-domain-controller:389
   LDAP_BIND_DN=CN=ServiceAccount,OU=ServiceAccounts,DC=company,DC=com
   LDAP_BIND_PASSWORD=your-service-account-password
   LDAP_BASE_DN=DC=company,DC=com
   ```

3. **Update `action-executor.service.js`**:
   - Implement `resetPasswordInAD()` method
   - Implement `unlockAccountInAD()` method
   - Implement `grantPermissionInAD()` method

### Email/SMS Integration (TODO)

To send notifications:

1. **Email**: Use existing email service or add:

   ```env
   SMTP_HOST=smtp.company.com
   SMTP_PORT=587
   SMTP_USER=notifications@company.com
   SMTP_PASSWORD=your-password
   ```

2. **SMS**: Use existing `fast2sms.service.js` or similar

## Security Considerations

### ⚠️ Current Implementation (Development)

- **Password Storage**: Currently stores plain text password hash (NOT SECURE)
- **Password Transmission**: Returns password in API response (NOT SECURE)
- **No AD Integration**: Only updates local database

### ✅ Production Requirements

1. **Password Hashing**:

   ```javascript
   import bcrypt from "bcrypt";
   const hashedPassword = await bcrypt.hash(newPassword, 10);
   ```

2. **Secure Password Delivery**:

   - Send via encrypted email
   - Send via SMS (if available)
   - NEVER return password in API response
   - Force password change on first login

3. **Audit Logging**:

   - Log all auto-resolved actions
   - Track who/what triggered the action
   - Store execution results

4. **Access Control**:

   - Verify requester identity
   - Check authorization before executing
   - Rate limit auto-resolution attempts

5. **Active Directory Integration**:
   - Use service account with minimal permissions
   - Encrypt LDAP credentials
   - Validate all inputs before AD operations

## API Usage

### Automatic (During Ticket Creation)

Auto-resolution runs automatically when tickets are created via:

- Chat interface
- Email pipeline
- API ticket creation

### Manual Trigger

You can manually trigger auto-resolution:

```bash
POST /api/tickets/auto-resolve
{
  "ticket_id": 123,
  "ticket_type": "glpi"
}
```

## Monitoring

### Logs to Watch

- `🤖 Analyzing ticket for auto-resolution` - Analysis started
- `✅ Can auto-resolve` - Ticket can be auto-resolved
- `⚡ Executing action` - Action execution started
- `✅ Action executed successfully` - Action completed
- `❌ Error executing action` - Action failed

### Metrics to Track

- Auto-resolution success rate
- Actions executed per day
- Average resolution time
- Action execution failures

## Troubleshooting

### Action Not Executing

1. Check OpenAI API key is configured
2. Verify ticket matches basic task patterns
3. Check AI confidence score (needs ≥70%)
4. Review execution logs for errors

### Password Reset Not Working

1. Verify user exists in database
2. Check database permissions
3. Review password update query
4. Check for AD integration errors (if configured)

### False Positives

- Adjust confidence threshold (currently 70%)
- Refine basic task patterns
- Improve AI prompt for better detection
- Add more specific validation rules

## Future Enhancements

1. **Multi-System Integration**:

   - Active Directory
   - LDAP
   - Azure AD
   - Google Workspace

2. **Advanced Actions**:

   - Software installation requests
   - VPN access provisioning
   - Email account creation
   - Shared folder access

3. **Workflow Automation**:

   - Multi-step approvals
   - Conditional actions
   - Integration with ITSM tools

4. **Smart Learning**:
   - Learn from successful resolutions
   - Improve action detection
   - Optimize execution paths
