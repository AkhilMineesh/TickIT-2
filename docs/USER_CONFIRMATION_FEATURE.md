# User Confirmation Feature

## Overview

The mini-agent now includes a user confirmation feature that requires explicit approval from the user on the target device before executing commands. This adds an important security layer to prevent unauthorized command execution.

## How It Works

### 1. Task Creation (Support Staff)

When a support staff member creates a task:

- They can choose whether to require user confirmation (checkbox in UI)
- Default is **enabled** (requires confirmation)
- A confirmation dialog shows the command preview before creating the task

### 2. Task Status Flow

```
Created → awaiting_confirmation → pending → running → completed/failed
                              ↓
                         cancelled (if denied)
```

### 3. User Confirmation (Target Device)

When the agent receives a task that requires confirmation:

1. Agent shows a Windows message box to the user
2. Message displays:
   - Device ID
   - Task ID
   - Command type
   - Command preview (first 500 characters)
3. User can:
   - **Yes**: Approve and execute
   - **No**: Deny and cancel

### 4. Execution

- If approved: Task status changes to `pending`, then `running`, then `completed`/`failed`
- If denied: Task status changes to `cancelled` with error message

## Database Schema

### New Fields

- `requires_user_confirmation` (BOOLEAN): Whether user approval is required
- `user_confirmed` (BOOLEAN): Whether user has confirmed execution
- New status: `awaiting_confirmation`

### Migration

Run migration `028_add_user_confirmation_to_agent_tasks.sql` to add these fields to existing databases.

## UI Changes

### AgentTaskModal

- Added confirmation dialog before creating task
- Shows command preview
- Checkbox to enable/disable user confirmation requirement
- Displays "Awaiting User Confirmation" status

### Status Indicators

- **Pending**: Task ready to execute (no confirmation needed or already confirmed)
- **Awaiting Confirmation**: Waiting for user approval on target device
- **Running**: Command is executing
- **Completed**: Command finished successfully
- **Failed**: Command failed
- **Cancelled**: User denied execution

## Agent Behavior

### Confirmation Request

The agent uses PowerShell to show a Windows Forms message box:

```powershell
Add-Type -AssemblyName System.Windows.Forms
$result = [System.Windows.Forms.MessageBox]::Show(...)
```

### Timeout

- Confirmation dialog has a 5-minute timeout
- If user doesn't respond, task is cancelled
- Agent continues polling for other tasks

## Security Benefits

1. **Prevents Unauthorized Execution**: Users must explicitly approve commands
2. **Transparency**: Users see exactly what command will run
3. **Audit Trail**: All confirmations/denials are logged
4. **User Control**: Users can deny suspicious commands

## Configuration

### Disable Confirmation (Not Recommended)

Support staff can uncheck "Require user confirmation" when creating tasks. This should only be used for:

- Trusted environments
- Automated maintenance tasks
- Emergency situations

### Best Practices

1. **Always require confirmation** for user machines
2. **Explain commands** in ticket notes before creating tasks
3. **Use descriptive task names** that users can understand
4. **Monitor denied tasks** to identify security concerns

## Example Flow

1. Support staff creates task: "Flush DNS Cache"
2. Confirmation dialog shows command: `ipconfig /flushdns`
3. Support confirms → Task created with `awaiting_confirmation` status
4. Agent polls and receives task
5. Windows message box appears on user's machine
6. User sees: "Do you want to allow this command to execute?"
7. User clicks "Yes"
8. Agent executes command
9. Results posted back to server
10. Support staff sees completion in UI

## Troubleshooting

### User Not Seeing Confirmation Dialog

- Check if agent is running
- Verify task status is `awaiting_confirmation`
- Check agent logs for errors
- Ensure PowerShell execution policy allows scripts

### Confirmation Dialog Not Appearing

- Agent may be running as a service without desktop access
- Run agent in user context, not system context
- Check Windows user session

### Task Stuck in "Awaiting Confirmation"

- User may have closed the dialog without responding
- Check agent logs
- Task will timeout after 5 minutes
- Support can cancel and recreate task
