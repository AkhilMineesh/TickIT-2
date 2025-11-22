# Team Queue & Escalation Workflow - Detailed Explanation

## 📋 Team Queue

### What is it?

A **shared pool** of tickets assigned to your team but not yet assigned to a specific team member.

### Visual Example:

```
┌─────────────────────────────────────────────────────────────┐
│  Software Team Dashboard                                     │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  📊 My Tickets (2)                                           │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ 🎫 #1230 - Password Reset                            │  │
│  │    Status: Processing | SLA: 15min remaining         │  │
│  │    [Update Status] [View Details]                    │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  📥 Team Queue (3 tickets available)                        │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ 🎫 #1234 - VPN Connection Issue                      │  │
│  │    Priority: High | Created: 2h ago | SLA: 1h left  │  │
│  │    [Claim Ticket] ← Click to assign to yourself      │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ 🎫 #1235 - Software Installation Request             │  │
│  │    Priority: Medium | Created: 1h ago                │  │
│  │    [Claim Ticket]                                     │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ 🎫 #1236 - Database Access Issue                     │  │
│  │    Priority: High | Created: 30min ago               │  │
│  │    [Claim Ticket]                                     │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### How it works:

1. **AI assigns ticket to team** (not specific member)

   - `_groups_assign_id = 2` (Software Team)
   - `_users_id_assign = null`
   - Status: "New"

2. **Ticket appears in Team Queue**

   - All Software Team members see it
   - Shows priority, SLA time remaining, creation time

3. **Member claims ticket**

   - Clicks "Claim Ticket" button
   - `_users_id_assign` is set to their user ID
   - Ticket moves from "Team Queue" to "My Tickets"
   - Status changes to "Processing (assigned)"

4. **SLA starts counting**
   - Response SLA timer starts when ticket is claimed
   - Member is now responsible for meeting SLA

---

## 🚨 Escalation Workflow

### What is it?

A process to **transfer responsibility** when a team member cannot resolve a ticket.

### When to escalate:

1. **Lack of expertise**

   - "I don't know how to fix this"
   - "This requires specialized knowledge"

2. **Resource constraints**

   - "I need access to server X"
   - "This requires approval from team head"

3. **Complexity**

   - "This is more complex than expected"
   - "Needs multiple people to resolve"

4. **SLA at risk**
   - "I won't meet the deadline"
   - "Need help to resolve quickly"

### Escalation Options:

#### Option 1: Reassign to Another Team Member

```
Member A → Member B (same team)
```

- **Use case**: "Member B has more experience with this"
- **Action**: Transfer ticket to another team member
- **Result**: Ticket stays in same team, different assignee

#### Option 2: Escalate to Team Head

```
Member A → Team Head (for review/reassignment)
```

- **Use case**: "Need team head's decision"
- **Action**: Escalate to team head/admin
- **Result**: Team head reviews and either:
  - Reassigns to another member
  - Takes it themselves
  - Escalates to another team

#### Option 3: Request Help/Consultation

```
Member A → Keep ticket but get help
```

- **Use case**: "I can handle it but need advice"
- **Action**: Request consultation (doesn't transfer ownership)
- **Result**: Other members can add notes/advice

#### Option 4: Escalate to Different Team

```
Software Team → Network Team
```

- **Use case**: "This is actually a network issue"
- **Action**: Transfer to different team
- **Result**: Ticket moves to other team's queue

### Visual Escalation Flow:

```
┌─────────────────────────────────────────────────────────────┐
│  Ticket #1234 - VPN Connection Issue                       │
│  Assigned to: Member A (Software Team)                      │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Member A's Actions:                                        │
│                                                              │
│  [Update Status] [Add Note] [Escalate ▼]                    │
│                                                              │
│  When clicking "Escalate", dropdown shows:                   │
│  ┌──────────────────────────────────────────────┐          │
│  │ 🔄 Reassign to Team Member                   │          │
│  │    → Select: [Member B ▼] [Member C ▼]      │          │
│  │                                               │          │
│  │ ⬆️  Escalate to Team Head                    │          │
│  │    → Team Head reviews and decides           │          │
│  │                                               │          │
│  │ 💬 Request Help (Keep Assignment)            │          │
│  │    → Get advice without transferring         │          │
│  │                                               │          │
│  │ 🔀 Transfer to Different Team                 │          │
│  │    → [Network Team ▼] [Hardware Team ▼]      │          │
│  └──────────────────────────────────────────────┘          │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Escalation Reasons (Required Field):

When escalating, member must provide:

- **Reason**: Why they're escalating
- **What they tried**: Steps already attempted
- **What's needed**: What would help resolve it

Example:

```
Reason: "Lack of expertise"
What I tried: "Checked user permissions, verified credentials"
What's needed: "Requires database admin access which I don't have"
```

---

## 🔄 Complete Workflow Example

### Scenario: VPN Connection Issue

**Step 1: Ticket Created via Chatbot**

```
User: "I can't connect to VPN"
↓
AI creates ticket:
  - _groups_assign_id = 1 (Network Team)
  - _users_id_assign = null
  - Status: "New"
```

**Step 2: Ticket in Team Queue**

```
Network Team Queue:
  🎫 #1234 - VPN Connection Issue
     Priority: High | SLA: 2h response time
     [Claim Ticket]
```

**Step 3: Member Claims Ticket**

```
Member A clicks "Claim Ticket"
↓
Ticket updates:
  - _users_id_assign = Member A's ID
  - Status: "Processing (assigned)"
  - Response SLA timer starts
↓
Ticket moves to "My Tickets"
```

**Step 4: Member Works on Ticket**

```
Member A investigates:
  - Checks VPN server logs
  - Verifies user credentials
  - Tests connection
```

**Step 5: Member Needs Help**

```
Member A realizes:
  - Issue requires firewall rule change
  - Only Network Team Head has access
↓
Member A escalates to Team Head
```

**Step 6: Team Head Reviews**

```
Team Head sees escalated ticket:
  - Reviews Member A's notes
  - Sees what was tried
  - Decides: "I'll handle this myself"
↓
Team Head reassigns to themselves
```

**Step 7: Resolution**

```
Team Head:
  - Makes firewall rule change
  - Tests VPN connection
  - Updates ticket status to "Solved"
  - Fills resolution form
```

---

## 📊 Benefits

### Team Queue Benefits:

✅ **Load Balancing**: Tickets distributed based on availability
✅ **Flexibility**: Members can choose tickets they're comfortable with
✅ **Visibility**: Everyone sees what needs attention
✅ **Priority Handling**: High-priority tickets get claimed first

### Escalation Benefits:

✅ **Knowledge Sharing**: Members learn from escalations
✅ **SLA Protection**: Prevents tickets from getting stuck
✅ **Quality**: Complex issues go to experts
✅ **Accountability**: Clear ownership at each stage

---

## 🎯 Implementation Considerations

### For Team Queue:

1. **Auto-assignment option**: AI can assign directly to member OR to team
2. **Priority sorting**: High-priority tickets appear first
3. **SLA indicators**: Show time remaining prominently
4. **Claim notifications**: Notify team when high-priority ticket available

### For Escalation:

1. **Escalation history**: Track all escalations for learning
2. **SLA pause**: Pause SLA timer during escalation?
3. **Notifications**: Alert new assignee when ticket escalated
4. **Analytics**: Track escalation reasons to identify training needs

---

## ❓ Common Questions

**Q: What if no one claims a ticket from Team Queue?**
A: After X hours, auto-assign to least-busy team member, or alert team head.

**Q: Can I unclaim a ticket?**
A: Yes, but only if you haven't started working on it. Once status changes from "New", you should escalate instead.

**Q: What happens to SLA when escalating?**
A: Depends on policy:

- Option 1: SLA continues (time keeps counting)
- Option 2: SLA pauses during escalation
- Option 3: SLA resets for new assignee

**Q: Can team head see all team tickets?**
A: Yes, team heads have a special view showing:

- All tickets in team queue
- All tickets assigned to team members
- All escalated tickets

