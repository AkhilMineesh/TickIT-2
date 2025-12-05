# Agent User Confirmation Guide

## Where to Confirm?

When a task requires user confirmation, a **Windows message box** will appear on the **Windows PC where the agent is running**.

### What You'll See:

A Windows dialog box will pop up on your screen with:

```
┌─────────────────────────────────────────────┐
│  TickIT Agent - Permission Required         │
├─────────────────────────────────────────────┤
│                                             │
│  TickIT Agent: Command Execution Request    │
│                                             │
│  Device: Akash                              │
│  Task ID: 4b807a50-68f0-4b81...            │
│                                             │
│  Command Type: POWERSHELL                   │
│  Command:                                   │
│  Get-CimInstance Win32_OperatingSystem...   │
│                                             │
│  Do you want to allow this command to       │
│  execute on your computer?                  │
│                                             │
│  [Yes]  [No]                                │
└─────────────────────────────────────────────┘
```

### What to Do:

1. **Look at your Windows PC screen** (where agent is running)
2. **Find the message box** - it should be visible on your desktop
3. **Click "Yes"** to approve the command
4. **Click "No"** to deny the command

---

## Troubleshooting

### Confirmation Dialog Not Appearing?

**Possible reasons:**

1. **Agent running as service/system user:**

   - The dialog can't show if agent runs as a Windows service
   - **Fix:** Run agent in user context (not as service)

2. **User not logged in:**

   - Dialog needs an active user session
   - **Fix:** Make sure you're logged into Windows

3. **Dialog hidden behind other windows:**

   - Check taskbar for the dialog
   - **Fix:** Alt+Tab to find it, or minimize other windows

4. **PowerShell execution policy:**
   - Dialog might fail to show
   - **Fix:** Check agent logs for errors

### How to Check:

**Look at agent console window:**

```
[INFO] Task requires user confirmation...
[WARN] Task was denied by user  ← This means dialog appeared but was denied
```

**Or check agent logs:**

```cmd
type tickit-agent.log
```

---

## Disable User Confirmation (Not Recommended)

If you want to skip confirmation for testing:

1. In TickIT UI, when creating task:
   - **Uncheck** "Require user confirmation on target device"
   - Task will execute immediately without asking

**⚠️ Warning:** Only disable for trusted environments or testing!

---

## Best Practices

1. **Keep agent window visible** - So you can see when confirmation is needed
2. **Check agent logs** - If dialog doesn't appear, check logs
3. **Run agent as user** - Not as system service for GUI dialogs
4. **Review commands** - Always review what command will run before approving
