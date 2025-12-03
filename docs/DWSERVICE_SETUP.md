# DWService Remote Desktop Integration

## Overview

DWService is a free, open-source remote desktop solution that allows support staff to remotely assist users. End users must install DWAgent on their device and enter an installation code to link their device to your DWService dashboard.

## How DWService Works

1. **Support Staff** creates agents in DWService dashboard
2. **Each agent** has a unique installation code
3. **End Users** download and install DWAgent on their device
4. **During installation**, users enter the installation code
5. **Device appears** as "Available" in DWService dashboard
6. **Support Staff** connects to the device from the dashboard

## Features

- ✅ **Agent-Based**: Each device requires an agent with installation code
- ✅ **Cross-platform**: Windows, Mac, Linux support
- ✅ **Free & Open Source**: No licensing costs
- ✅ **Session Recording**: Optional session recording for audit
- ✅ **File Transfer**: Transfer files during remote sessions
- ✅ **Terminal Access**: Command-line access when needed
- ✅ **Self-hosted Option**: Can be self-hosted for enterprise control

---

## Setup Steps

### Step 1: Create DWService Account

1. **Visit DWService Website:**

   - Go to https://www.dwservice.net
   - Click "Sign Up" or "Register"

2. **Create Account:**

   - Enter your email address
   - Choose a password
   - Complete the registration

3. **Log In:**
   - After registration, log in to your account
   - You'll see the DWService dashboard

### Step 2: Create Agents in DWService Dashboard

1. **Navigate to Agents:**

   - In your DWService dashboard, go to "Agents" section
   - Click "Create New Agent" or "Add Agent"

2. **Configure Agent:**

   - Give the agent a name (e.g., "Ticket-12345" or user's name)
   - Copy the **installation code** that is generated
   - Save the agent

3. **Note the Installation Code:**
   - Each agent has a unique installation code
   - You'll need this code to assign it to tickets in TickIT

### Step 3: Configure TickIT

#### Environment Variables

Add to your `.env.local`:

```env
# DWService Configuration
DWSERVICE_ENABLED=true
DWSERVICE_SERVER_URL=https://www.dwservice.net  # Or your self-hosted URL
```

#### Database Migration

Run the migration to create the necessary tables:

```sql
-- Run this in Supabase SQL Editor
-- File: supabase-migrations/025_create_dwservice_agents.sql
```

Or run it manually in Supabase SQL editor.

---

## TickIT Integration

### How It Works

1. **Support staff** opens a ticket that requires remote assistance
2. **Clicks "Request Remote Support"** button in ticket details
3. **Enters installation code** from DWService dashboard
4. **System assigns code** to the ticket and stores it
5. **Share instructions** with requester (download DWAgent, install, enter code)
6. **Device appears** in DWService dashboard when ready
7. **Support staff connects** from DWService dashboard
8. **Session is logged** in ticket history

### Access Control

- Only **support employees** (Network, Software, Hardware teams) and **admins** can assign installation codes
- Regular **employees** (role = 'employee') CANNOT assign codes - they are the requesters who receive and use the codes
- Installation codes are **linked to specific tickets**
- All remote sessions are **logged** in ticket conversations
- Device status is **tracked** (pending, installing, available, offline, in_use)

---

## Usage Guide

### For Support Staff

1. **Create Agent in DWService:**

   - Log in to DWService dashboard
   - Create a new agent
   - Copy the installation code

2. **Assign Code to Ticket:**

   - Open the ticket in TickIT
   - Click **"Remote Support"** button
   - Enter the installation code
   - Optionally enter an agent name
   - Click "Assign Code"

3. **Share Instructions:**

   - Copy the installation code
   - Share download links and instructions with requester
   - Wait for device to appear as "Available" in DWService dashboard

4. **Connect to Device:**
   - Go to DWService dashboard
   - Find the device in "Agents" list
   - Click "Connect" when device shows as "Available"
   - Session will be logged in ticket history

### For End Users (Requesters)

1. **Receive Installation Code:**

   - Support staff will provide you with an installation code
   - You'll also receive download links

2. **Download DWAgent:**

   - Visit the official download page: https://www.dwservice.net/en/download.html
   - Select your operating system (Windows, Mac, or Linux) to download the installer

3. **Install DWAgent:**

   - Run the installer on your device
   - During installation, select **"Enter installation code"**
   - Enter the code provided by support staff
   - Complete the installation

4. **Device Ready:**
   - Your device will appear as "Available" in the support dashboard
   - Support staff can now connect to assist you
   - You can see when they're connected

---

## Database Schema

### dwservice_agents Table

Stores agent information and installation codes:

- `id` - Unique agent ID
- `agent_name` - Name/identifier for the agent
- `installation_code` - Unique installation code from DWService
- `device_name` - Device name (populated after installation)
- `device_status` - Status: pending, installing, available, offline, in_use
- `ticket_id` - Associated ticket ID
- `ticket_source` - glpi or sap
- `assigned_to_user_id` - User who will install the agent
- `assigned_by_user_id` - Support staff who assigned the code
- `created_at`, `updated_at`, `last_connected_at` - Timestamps

### dwservice_connection_logs Table

Logs all remote support connections:

- `id` - Unique log ID
- `agent_id` - Reference to agent
- `ticket_id` - Associated ticket
- `connected_by_user_id` - Support staff who connected
- `connection_started_at`, `connection_ended_at` - Timestamps
- `duration_seconds` - Connection duration
- `status` - active, completed, terminated, failed

---

## Configuration

### Environment Variables

```env
# DWService Configuration
DWSERVICE_ENABLED=true
DWSERVICE_SERVER_URL=https://www.dwservice.net  # Or your self-hosted URL
DWSERVICE_SESSION_TIMEOUT=3600  # 1 hour in seconds (optional)
```

### Self-Hosted DWService

If you want to self-host DWService:

1. **Install DWService Server:**

   ```bash
   # Download from https://github.com/dwservice/dwservice
   # Or use Docker:
   docker run -d -p 8080:8080 dwservice/dwservice
   ```

2. **Configure Server:**

   - Set up domain/SSL certificate
   - Configure authentication
   - Set up user accounts for support staff

3. **Update TickIT Configuration:**
   - Set `DWSERVICE_SERVER_URL` to your self-hosted URL
   - Update download links in the service if needed

---

## Security Considerations

1. **Installation Codes**: Unique per agent, stored securely
2. **Permission Required**: Users must explicitly install and enter code
3. **Audit Trail**: All connections logged in ticket history
4. **Encrypted**: DWService uses encrypted connections
5. **Revocable**: Support staff can disconnect at any time
6. **Device Tracking**: Status tracked (available, offline, in_use)

---

## Troubleshooting

### Installation Code Not Working

- Verify code is correct (no extra spaces)
- Check if code is already assigned to another ticket
- Ensure agent exists in DWService dashboard

### Device Not Appearing as Available

- Verify DWAgent is installed correctly
- Check if installation code was entered correctly
- Ensure device has internet connection
- Check DWService dashboard for agent status

### Cannot Connect to Device

- Verify device shows as "Available" in dashboard
- Check firewall settings on user's device
- Verify internet connectivity
- Try refreshing DWService dashboard

### Agent Already Assigned

- Each installation code can only be assigned to one ticket
- Check if code is already in use
- Create a new agent in DWService dashboard if needed

---

## API Endpoints

### Assign Installation Code

```
POST /api/remote-support/assign-code
Body: {
  ticketId: string,
  installationCode: string,
  agentName?: string,
  requesterUserId?: string,
  ticketSource: 'glpi' | 'sap'
}
```

### Get Agent Info

```
GET /api/remote-support/agent?ticketId=xxx&ticketSource=glpi
```

### Update Agent Status

```
PUT /api/remote-support/agent
Body: {
  agentId: string,
  action?: 'connect' | 'disconnect',
  updates?: { device_status, device_name, ... }
}
```

---

## Support

For DWService-specific issues:

- Documentation: https://dwservice.net/docs
- GitHub: https://github.com/dwservice/dwservice
- Community: https://dwservice.net/community

For TickIT integration issues:

- Check ticket conversations for session logs
- Review API logs for connection errors
- Contact system administrator

---

## Migration from Old System

If you were using the old link-based system:

1. **Run Database Migration:**

   ```sql
   -- Run: supabase-migrations/025_create_dwservice_agents.sql
   ```

2. **Update Environment Variables:**

   - Ensure `DWSERVICE_ENABLED=true`
   - Set `DWSERVICE_SERVER_URL` if using self-hosted

3. **Create Agents:**

   - Create agents in DWService dashboard
   - Get installation codes

4. **Start Using:**
   - Assign codes to tickets via UI
   - Share instructions with requesters
