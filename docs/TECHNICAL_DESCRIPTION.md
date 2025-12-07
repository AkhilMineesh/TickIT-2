# TickIT - Technical Project Description

## Project Overview

**TickIT** (also branded as **PowerGrid**) is a comprehensive enterprise ticketing and support management system built with Next.js 15. It integrates multiple ticket sources (GLPI, Email, Chat, SolMan), provides AI-powered ticket routing and resolution, implements SLA tracking, and offers role-based dashboards for different user types.

## Technology Stack

### Frontend

- **Framework**: Next.js 15.5.4 (App Router, Turbopack)
- **React**: 19.1.0
- **Styling**: Tailwind CSS 4.1.14
- **Animations**: Framer Motion 12.23.22
- **Charts**: React Chart.js 2 (Chart.js 5.3.0)
- **Icons**: Lucide React 0.554.0
- **Markdown**: React Markdown 10.1.0

### Backend & Database

- **Database**: Supabase (PostgreSQL)
- **ORM/Client**: @supabase/supabase-js 2.57.4
- **API**: Next.js API Routes (Server Actions)

### AI & Integrations

- **AI Providers**: OpenAI (GPT), Google Gemini
- **Email**: Gmail API (googleapis), Nodemailer
- **External Systems**: GLPI (ITSM), SolMan (SAP Solution Manager)

### Deployment

- **Platform**: Vercel
- **Environment**: Node.js with ES Modules

## Architecture & Data Flow

### High-Level Architecture

```
┌─────────────────┐
│   External      │
│   Sources       │
│  (GLPI, Email,  │
│   Chat, SolMan) │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Sync Services  │
│  (Polling,      │
│   Webhooks)     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐      ┌─────────────────┐
│   Supabase      │◄────►│  Next.js App   │
│   PostgreSQL    │      │  (Frontend +   │
│                 │      │   API Routes)  │
└─────────────────┘      └─────────────────┘
         │                        │
         │                        ▼
         │              ┌─────────────────┐
         │              │  AI Services     │
         │              │  (OpenAI/Gemini) │
         │              └─────────────────┘
         │
         ▼
┌─────────────────┐
│  SLA Engine      │
│  (Tracking &     │
│   Alerts)        │
└─────────────────┘
```

### Authentication Flow

1. **Login** (`/login`):

   - User submits email/password
   - Supabase query: `SELECT * FROM users WHERE email = ?`
   - Password comparison (plain text hash stored in DB - **Note: This is a security concern**)
   - Full user record (excluding `password_hash`) stored in `localStorage` via `storeUser()`
   - Role-based redirect:
     - `super admin` → `/super_admin`
     - `admin` with `team_id` → `/support`
     - `admin` without `team_id` → `/admin`
     - `employee` → `/employee`

2. **Route Protection** (`RouteGuard` component):

   - Checks `localStorage` for user data
   - Validates role against `allowedRoles` prop
   - Redirects unauthorized users to appropriate dashboard
   - Handles role normalization (`"super admin"` vs `"super_admin"`)

3. **Session Management**:
   - Client-side only (localStorage)
   - No server-side session validation
   - Logout clears localStorage and redirects to `/login`

## Database Schema

### Core Tables

#### `users`

- `user_id` (PK)
- `email`, `password_hash`
- `full_name`, `username`
- `role` (`employee`, `admin`, `super admin`)
- `group_id` (FK → `groups`)
- `team_id` (for team heads)
- `glpi_id` (for GLPI integration)

#### `ticket_details`

- `id` (PK, GLPI ticket ID)
- `name`, `content`
- `status_id`, `status_label` (New, Processing (assigned), Processing (planned), Pending, Solved, Closed)
- `priority_id`, `priority_label` (Very Low, Low, Medium, High, Very High)
- `urgency_id`, `impact_id`
- `requesttypes_id`, `requesttypes_label` (Helpdesk, Email, Chat, GLPI)
- `itilcategory_id`, `itilcategory_label`
- `_users_requester_id` (FK → `users`)
- `_groups_assign_id` (FK → `groups`)
- `_users_id_assign` (assigned user)
- `type_id`, `type_label` (Incident, Request)
- `created_at`, `updated_at`

#### `solman_tickets`

- `id` (PK)
- `title`, `description`
- `status`, `priority`, `incident_type`
- `requester_email`, `requester_name`
- `group_assigned_id` (FK → `groups`)
- `category`, `system_id`, `component`
- `created_at`, `updated_at`

#### `groups`

- `id` (PK)
- `name` (e.g., "Hardware Team", "Software Team")
- Other metadata

#### `sla_definitions`

- SLA rules based on priority, category, etc.
- Business hours configuration
- Deadline calculations

#### `sla_tracking`

- Tracks SLA status per ticket
- Calculated deadlines
- Business hours elapsed

#### `sla_alerts`

- Alert notifications for SLA violations
- Read/unread status

## Key Features & Workflows

### 1. Multi-Source Ticket Aggregation

**GLPI Integration**:

- Polling service (`glpi-polling.service.js`) syncs tickets from GLPI API
- Runs via cron job or manual script: `npm run sync:glpi`
- Maps GLPI fields to `ticket_details` schema
- Tracks last sync timestamp in `sync_config` table

**Email Integration**:

- Gmail API webhook (`/api/email/webhook`)
- Email processing pipeline (`email-pipeline.service.js`)
- Extracts ticket info from emails
- Creates tickets in `ticket_details`

**Chat Integration**:

- AI-powered chat interface (`ChatInterface.jsx`)
- Uses OpenAI/Gemini for ticket creation
- Generates structured ticket data via `glpi-request-generator.service.js`

**SolMan Integration**:

- Separate table (`solman_tickets`)
- API endpoints: `/api/solman/tickets`
- Normalized in dashboards to match `ticket_details` schema

### 2. Role-Based Dashboards

#### Employee Dashboard (`EmployeeDashboard.jsx`)

- Views only tickets where `_users_requester_id = user.glpi_id`
- Features:
  - Ticket statistics (filtered by time range: 24h, 7days, 30days, all)
  - Recent activity feed
  - Search & filter tickets
  - Ticket detail overlay
- Client-side filtering (loads last 30 days, filters in browser)

#### Admin Dashboard (`AdminDashboard.jsx`)

- **Group-Based Filtering**: Admins see tickets where `_groups_assign_id = user.group_id`
- **Super Admins**: See all tickets (no group filter)
- Features:
  - Comprehensive statistics (total, by status, by priority, resolution rate, etc.)
  - Time range filters (separate for stats and charts)
  - Charts:
    - Line chart: Ticket trends over time
    - Doughnut chart: Tickets by status (all 6 statuses in legend)
    - Bar chart: Top recurring issues (single color)
  - Team management view (shows group members)
  - Ticket list with filters (status, category, source)
- **Data Normalization**: `solman_tickets` normalized to match `ticket_details` schema
- **Performance Optimization**: Uses `useRef` to cache `filteredTickets` and prevent unnecessary recalculations when chart filters change

#### Super Admin Dashboard (`SuperAdminDashboard.jsx`)

- Similar to Admin Dashboard but:
  - No group filtering (sees all tickets)
  - Additional system-wide analytics
  - All groups and teams visible

#### Support Dashboard (`SupportDashboard.jsx`)

- For team heads (`admin` role with `team_id`)
- Team-specific ticket management
- Workload distribution

### 3. AI-Powered Ticket Routing

**LLM Router Service** (`llm-router.service.js`):

- Analyzes ticket content using AI
- Determines:
  - Category
  - Priority
  - Assigned group
  - Auto-resolution possibility

**Self-Service Service** (`self-service.service.js`):

- Attempts to auto-resolve common issues
- Provides knowledge base responses
- Escalates to human agents if needed

### 4. SLA Tracking Engine

**SLA Engine Service** (`sla-engine.service.js`):

- Calculates business hours (configurable: default 9 AM - 5 PM, Mon-Fri)
- Tracks deadlines based on priority/category rules
- Generates alerts for violations
- Updates `sla_tracking` and `sla_alerts` tables
- Cron job: `/api/sla/cron` (runs periodically)

**SLA Calculation Flow**:

1. Ticket created → SLA definition matched
2. Deadline calculated based on business hours
3. Tracking record created in `sla_tracking`
4. Periodic checks update elapsed time
5. Alerts generated when approaching/violating deadline

### 5. Ticket Assignment & Workload Management

**Ticket Assignment Service** (`ticket-assignment.service.js`):

- Automatic assignment based on:
  - Group workload
  - User availability
  - Skill matching
- Manual assignment via API: `/api/tickets/claim`

**Workload Calculator** (`workload-calculator.service.js`):

- Calculates current workload per user/group
- Considers:
  - Active tickets
  - Priority weighting
  - SLA deadlines

## Component Structure

### Layout Components

- `Header.jsx`: Global navigation header
- `RouteGuard.jsx`: Authentication & authorization wrapper
- Layout files: `admin/layout.js`, `employee/layout.js`, `super_admin/layout.js`

### Dashboard Components

- `EmployeeDashboard.jsx`: Employee view
- `AdminDashboard.jsx`: Admin view (group-filtered)
- `SuperAdminDashboard.jsx`: Super admin view (all tickets)
- `SupportDashboard.jsx`: Team head view

### Shared Components

- `TicketStats.jsx`: Statistics cards
- `SearchOptions.jsx`: Ticket search/filter UI
- `TicketOverlay.jsx`: Ticket detail modal
- `EnhancedTicketDetail.jsx`: Full ticket view
- `NotificationBell.jsx`: SLA alerts notification

### Chat Interface

- `ChatInterface.jsx`: AI chat for ticket creation
- Integrates with OpenAI/Gemini
- Generates structured ticket data
- Markdown rendering for responses

## API Endpoints

### Authentication

- `POST /api/auth/login`: Login endpoint (legacy, not actively used)

### Tickets

- `GET /api/tickets/claim`: Claim a ticket for assignment
- `POST /api/tickets/update-status`: Update ticket status

### SolMan

- `GET /api/solman/tickets`: List SolMan tickets (with filters)
- `POST /api/solman/tickets`: Create SolMan ticket
- `GET /api/solman/tickets/[id]`: Get specific ticket
- `PUT /api/solman/tickets/[id]`: Update ticket

### Email

- `POST /api/email/webhook`: Gmail webhook handler
- `POST /api/email/process`: Process email into ticket

### GLPI

- `POST /api/glpi/sync`: Trigger GLPI sync

### SLA

- `POST /api/sla/process`: Process SLA for a ticket
- `POST /api/sla/cron`: Cron job endpoint for SLA checks

### Chat

- `POST /api/chatreq`: Chat request handler (AI integration)

### Export

- `POST /api/export/pdf`: Generate PDF export of tickets

## Services & Background Jobs

### Sync Services

- **GLPI Polling Service** (`glpi-polling.service.js`):

  - Polls GLPI API for new/updated tickets
  - Batch processing with configurable size
  - Tracks sync state in `sync_config` table
  - Command: `npm run sync:glpi`

- **GLPI Sync Service** (`glpi-sync.service.js`):
  - Maps GLPI data to Supabase schema
  - Handles field transformations
  - Updates existing tickets or creates new ones

### Pipeline Services

- **Email Pipeline** (`email-pipeline.service.js`):

  - Processes incoming emails
  - Extracts ticket information
  - Creates tickets in database

- **Pipeline Service** (`pipeline.service.js`):
  - Orchestrates multi-source ticket processing
  - Coordinates between different sources

### AI Services

- **GLPI Request Generator** (`glpi-request-generator.service.js`):

  - Uses AI to generate structured ticket data from user messages
  - Validates and completes ticket fields
  - Handles category, priority, urgency, impact determination

- **LLM Router** (`llm-router.service.js`):

  - Routes tickets to appropriate groups/users
  - Uses AI to analyze ticket content

- **Self-Service** (`self-service.service.js`):
  - Attempts auto-resolution
  - Provides knowledge base responses

### SLA Services

- **SLA Engine** (`sla-engine.service.js`):
  - Calculates business hours
  - Tracks deadlines
  - Generates alerts
  - Updates tracking records

### Utility Services

- **Supabase Service** (`supabase.service.js`):

  - Database abstraction layer
  - Field mapping utilities
  - Ticket record building

- **Workload Calculator** (`workload-calculator.service.js`):
  - Calculates user/group workload
  - Used for assignment decisions

## Data Normalization Strategy

The system handles tickets from multiple sources with different schemas:

1. **Primary Schema**: `ticket_details` (from GLPI, Email, Chat)
2. **Secondary Schema**: `solman_tickets` (from SolMan)

**Normalization Function** (in `AdminDashboard.jsx` and `SuperAdminDashboard.jsx`):

- Maps `solman_tickets` fields to `ticket_details` format
- Priority mapping: SolMan → GLPI priority scale
- Status mapping: SolMan → GLPI status labels
- Adds metadata: `_source: 'solman_tickets'`, `_original: {...}`
- Ensures consistent display and filtering across sources

## State Management & Performance

### React Hooks Strategy

- **useState**: Component-level state (filters, UI state)
- **useEffect**: Data fetching, side effects
- **useMemo**: Expensive calculations (stats, filtered lists, chart data)
- **useRef**: Prevents infinite loops, caches computed values
- **useCallback**: Stable function references

### Performance Optimizations

- **Client-Side Filtering**: Load broader dataset (30 days), filter in browser
- **Memoization**: Cache filtered results to prevent recalculation on unrelated state changes
- **Reference Stability**: Use refs to maintain array/object references when content unchanged
- **Separate Chart Filters**: Independent time range for charts vs. stats to avoid unnecessary recalculations

## Environment Variables

Required environment variables:

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
GLPI_BASE_URL
GLPI_APP_TOKEN
GLPI_USER_TOKEN
OPENAI_API_KEY (optional)
GOOGLE_GEMINI_API_KEY (optional)
GMAIL_CLIENT_ID
GMAIL_CLIENT_SECRET
GMAIL_REFRESH_TOKEN
DWSERVICE_ENABLED (optional, default: false)
DWSERVICE_SERVER_URL (optional, default: https://www.dwservice.net)
```

## Deployment

- **Platform**: Vercel
- **Build Command**: `npm run build`
- **Cron Jobs**: Configured in `vercel.json` for:
  - GLPI sync
  - SLA processing
  - Email processing

## Security Considerations

⚠️ **Current Security Issues**:

1. **Password Storage**: Passwords stored as plain text hashes (not bcrypt/argon2)
2. **Client-Side Auth**: Authentication relies solely on localStorage (no server-side validation)
3. **No Session Management**: No token refresh or expiration
4. **API Security**: Some endpoints may lack proper authorization checks

**Recommendations**:

- Implement proper password hashing (bcrypt/argon2)
- Add JWT-based authentication with refresh tokens
- Implement server-side session validation
- Add role-based access control (RBAC) middleware for API routes

## Key Files Reference

### Core Application Files

- `src/app/login/page.js`: Login page
- `src/lib/auth.js`: Authentication utilities
- `src/lib/supabaseClient.js`: Supabase client initialization

### Dashboard Components

- `src/components/EmployeeDashboard.jsx`: Employee dashboard
- `src/components/AdminDashboard.jsx`: Admin dashboard
- `src/components/SuperAdminDashboard.jsx`: Super admin dashboard
- `src/components/SupportDashboard.jsx`: Support team dashboard

### Services

- `src/services/glpi-polling.service.js`: GLPI sync service
- `src/services/sla-engine.service.js`: SLA tracking engine
- `src/services/ticket-assignment.service.js`: Ticket assignment logic
- `src/services/llm-router.service.js`: AI routing service

### API Routes

- `src/app/api/`: All API endpoints
- `src/app/api/sla/cron/route.js`: SLA cron job
- `src/app/api/email/webhook/route.js`: Email webhook

### Scripts

- `src/scripts/sync-glpi-tickets.js`: Manual GLPI sync script
- `src/scripts/test-glpi-polling.js`: Test GLPI polling

## Development Workflow

1. **Local Development**: `npm run dev` (with Turbopack)
2. **GLPI Sync**: `npm run sync:glpi` (manual) or via cron
3. **Testing**: Various test scripts in `src/scripts/`
4. **Migrations**: SQL files in `supabase-migrations/`

## Future Enhancements (Potential)

- Real-time updates via Supabase Realtime
- WebSocket support for live notifications
- Advanced analytics and reporting
- Mobile app (React Native)
- Enhanced AI capabilities (multi-model routing)
- Improved security (JWT, OAuth2)
- Multi-tenant support
- Advanced SLA rules engine
