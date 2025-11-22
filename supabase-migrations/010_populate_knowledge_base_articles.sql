-- Populate Knowledge Base with Initial Articles
-- This migration adds sample FAQ and common issue articles for each category

-- General Category Articles
INSERT INTO knowledge_base_articles (title, content, summary, category, tags, status, created_at, updated_at) VALUES
(
  'How to Access the IT Helpdesk',
  '## Accessing IT Helpdesk

### Methods to Contact IT Support

1. **Chat Interface**
   - Navigate to the Chat section in the application
   - Type your question or issue description
   - The AI assistant will help you or create a ticket if needed

2. **Email Support**
   - Send an email to: helpdesk@powergrid.com
   - Include a clear subject line and detailed description
   - Attach screenshots if applicable

3. **Phone Support**
   - Call IT Helpdesk at extension: x5555
   - Available during business hours (9 AM - 6 PM)
   - For urgent issues, mention "URGENT" in your request

### What to Include in Your Request
- Clear description of the issue
- Steps you''ve already tried
- Error messages (if any)
- Screenshots or relevant files
- Your contact information

### Response Times
- **Critical Issues**: Within 1 hour
- **High Priority**: Within 2 hours
- **Medium Priority**: Within 4 hours
- **Low Priority**: Within 1 business day',
  'Learn how to contact IT support through chat, email, or phone. Includes what information to provide and expected response times.',
  'General',
  ARRAY['helpdesk', 'support', 'contact', 'ticket'],
  'published',
  NOW(),
  NOW()
),
(
  'System Maintenance Schedule',
  '## System Maintenance Windows

### Regular Maintenance Schedule

**Weekly Maintenance**
- Every Sunday: 2:00 AM - 4:00 AM
- Systems may experience brief interruptions
- No user action required

**Monthly Maintenance**
- First Saturday of each month: 10:00 PM - 2:00 AM
- All systems will be unavailable
- Advance notice sent via email 48 hours prior

**Emergency Maintenance**
- Performed as needed for critical security updates
- Users notified via email and system notifications
- Typically scheduled during off-peak hours

### How to Stay Informed
- Check the status page: https://status.powergrid.com
- Subscribe to maintenance notifications
- Follow IT announcements in company portal

### What to Do During Maintenance
- Save all work before scheduled maintenance
- Log out of systems 15 minutes before maintenance window
- Wait for maintenance completion notification before logging back in',
  'Information about regular and emergency system maintenance schedules, including how to stay informed and what to do during maintenance windows.',
  'General',
  ARRAY['maintenance', 'schedule', 'downtime', 'updates'],
  'published',
  NOW(),
  NOW()
);

-- Network Category Articles
INSERT INTO knowledge_base_articles (title, content, summary, category, tags, status, created_at, updated_at) VALUES
(
  'How to Connect to Corporate WiFi',
  '## Connecting to Corporate WiFi

### Step-by-Step Instructions

1. **Enable WiFi on Your Device**
   - Open WiFi settings on your laptop or mobile device
   - Ensure WiFi is turned on

2. **Select Network**
   - Look for network: **POWERGRID-CORP**
   - This is the official corporate WiFi network
   - Do NOT connect to guest networks for work devices

3. **Enter Credentials**
   - Username: Your corporate email address
   - Password: Your domain password (same as your computer login)
   - Click "Connect"

4. **Accept Certificate** (if prompted)
   - Click "Trust" or "Accept" when certificate prompt appears
   - This is normal for corporate networks

### Troubleshooting

**Can''t See the Network?**
- Move closer to WiFi access points
- Restart your WiFi adapter
- Contact IT if network is not visible

**Connection Fails?**
- Verify your password is correct
- Check if your account is active
- Try forgetting the network and reconnecting
- Contact IT support if issue persists

**Slow Connection?**
- Move closer to access points
- Check if too many devices are connected
- Restart your device
- Report to IT if consistently slow',
  'Complete guide to connecting to the corporate WiFi network, including troubleshooting steps for common connection issues.',
  'Network',
  ARRAY['wifi', 'network', 'connectivity', 'wireless', 'corporate'],
  'published',
  NOW(),
  NOW()
),
(
  'VPN Connection Troubleshooting',
  '## VPN Connection Issues - Troubleshooting Guide

### Common VPN Problems and Solutions

**1. VPN Won''t Connect**

**Solution Steps:**
- Check your internet connection first
- Verify VPN server address: **vpn.powergrid.com**
- Ensure your credentials are correct
- Try disconnecting and reconnecting

**2. "Connection Timeout" Error**

**Possible Causes:**
- Firewall blocking VPN connection
- Network restrictions
- VPN server maintenance

**Solutions:**
- Check if you''re on a restricted network (public WiFi, hotels)
- Try connecting from a different network
- Contact IT if issue persists

**3. Slow VPN Performance**

**Improvements:**
- Connect to nearest VPN server location
- Close unnecessary applications
- Check your internet speed
- Restart VPN client

**4. VPN Disconnects Frequently**

**Solutions:**
- Update VPN client to latest version
- Check for network interruptions
- Increase connection timeout settings
- Contact IT for persistent disconnections

### VPN Client Setup

**Cisco AnyConnect:**
1. Download from company portal
2. Install the client
3. Add server: vpn.powergrid.com
4. Connect using your domain credentials

### Still Having Issues?
- Contact IT Helpdesk: helpdesk@powergrid.com
- Call: x5555
- Include error messages and screenshots',
  'Comprehensive troubleshooting guide for VPN connection issues, including common problems, solutions, and setup instructions.',
  'Network',
  ARRAY['vpn', 'remote', 'connectivity', 'cisco', 'anyconnect', 'troubleshooting'],
  'published',
  NOW(),
  NOW()
),
(
  'Network Printer Installation',
  '## Installing Network Printers

### Automatic Installation

1. **Open Settings**
   - Go to Windows Settings > Devices > Printers & scanners
   - Click "Add a printer or scanner"

2. **Search for Printer**
   - Windows will automatically search for available network printers
   - Select your department printer from the list
   - Click "Add device"

3. **Install Drivers**
   - Windows will automatically download and install drivers
   - Wait for installation to complete

### Manual Installation

1. **Get Printer IP Address**
   - Contact IT or check printer display for IP address
   - Common format: 192.168.x.x or 10.x.x.x

2. **Add Printer Manually**
   - Settings > Devices > Printers & scanners
   - Click "Add a printer or scanner"
   - Select "The printer that I want isn''t listed"
   - Choose "Add a printer using an IP address"
   - Enter the IP address
   - Click "Next" and follow prompts

### Troubleshooting

**Printer Not Found?**
- Ensure printer is powered on
- Verify printer is on same network
- Check printer IP address is correct
- Contact IT for assistance

**Print Jobs Stuck?**
- Cancel stuck jobs in print queue
- Restart print spooler service
- Restart printer
- Contact IT if issue persists

### Common Printer Locations
- **Floor 1**: Printer-1F-01 (Reception)
- **Floor 2**: Printer-2F-01 (IT Department)
- **Floor 3**: Printer-3F-01 (HR Department)',
  'Step-by-step guide to installing network printers, including automatic and manual installation methods, plus troubleshooting tips.',
  'Network',
  ARRAY['printer', 'network', 'installation', 'printing', 'hardware'],
  'published',
  NOW(),
  NOW()
);

-- Software Category Articles
INSERT INTO knowledge_base_articles (title, content, summary, category, tags, status, created_at, updated_at) VALUES
(
  'Outlook Email Setup and Configuration',
  '## Setting Up Outlook Email

### Initial Setup

1. **Open Outlook**
   - Launch Microsoft Outlook application
   - If first time, setup wizard will appear

2. **Add Account**
   - Enter your email: **yourname@powergrid.com**
   - Click "Connect"
   - Enter your domain password
   - Click "Sign in"

3. **Automatic Configuration**
   - Outlook will automatically detect server settings
   - Wait for account setup to complete

### Manual Configuration (If Needed)

**IMAP Settings:**
- Incoming mail server: mail.powergrid.com
- Port: 993 (SSL)
- Outgoing mail server: smtp.powergrid.com
- Port: 587 (TLS)
- Username: Your full email address
- Password: Your domain password

### Accessing Email via Web

**Outlook Web Access:**
- URL: https://mail.powergrid.com
- Login with your email and password
- Access email from any device with internet

### Common Issues

**Can''t Send Emails?**
- Check outgoing server settings
- Verify port 587 is not blocked
- Check firewall settings
- Contact IT if issue persists

**Emails Not Syncing?**
- Check internet connection
- Verify account credentials
- Restart Outlook
- Re-add account if needed

### Email Best Practices
- Regularly archive old emails
- Use folders to organize messages
- Set up rules for automatic sorting
- Keep mailbox under size limits',
  'Complete guide to setting up and configuring Outlook email, including manual settings, web access, and troubleshooting common issues.',
  'Software',
  ARRAY['outlook', 'email', 'setup', 'configuration', 'microsoft'],
  'published',
  NOW(),
  NOW()
),
(
  'Installing Approved Software',
  '## Software Installation Process

### Approved Software List

**Available Software:**
- Microsoft Office Suite
- Adobe Acrobat Reader
- Zoom
- Slack
- Visual Studio Code
- And other IT-approved applications

### Installation Methods

**1. Company Software Portal**
- Access: https://software.powergrid.com
- Login with your credentials
- Browse available software
- Click "Install" for desired software
- Follow installation prompts

**2. IT Request**
- For software not in portal
- Submit request via helpdesk
- Include business justification
- Wait for approval and installation

### Installation Requirements

**Before Installing:**
- Ensure you have admin rights (contact IT if needed)
- Check available disk space
- Close other applications
- Save all work

**During Installation:**
- Follow installation wizard
- Read license agreements
- Choose installation location (default recommended)
- Wait for completion

### Troubleshooting

**Installation Fails?**
- Check if you have admin rights
- Verify sufficient disk space
- Try running as administrator
- Contact IT for assistance

**Software Not Working?**
- Restart your computer
- Check if software is compatible with your OS
- Verify installation completed successfully
- Contact IT support

### Software Policy
- Only install IT-approved software
- Do not install unauthorized applications
- Report software issues immediately
- Keep software updated',
  'Guide to installing approved software through the company portal, including requirements, troubleshooting, and software policy information.',
  'Software',
  ARRAY['software', 'installation', 'applications', 'apps', 'portal'],
  'published',
  NOW(),
  NOW()
);

-- Hardware Category Articles
INSERT INTO knowledge_base_articles (title, content, summary, category, tags, status, created_at, updated_at) VALUES
(
  'Laptop Hardware Issues - Common Problems',
  '## Laptop Hardware Troubleshooting

### Common Hardware Issues

**1. Laptop Won''t Turn On**

**Troubleshooting Steps:**
- Check power adapter connection
- Verify power outlet is working
- Try removing battery (if removable) and using AC adapter only
- Hold power button for 30 seconds (hard reset)
- Contact IT if still not working

**2. Screen Issues**

**Black Screen:**
- Check if laptop is actually on (look for power LED)
- Try external monitor connection
- Adjust screen brightness (Fn + Brightness keys)
- Restart laptop

**Flickering Screen:**
- Update graphics drivers
- Check display cable connection
- Adjust screen refresh rate
- Contact IT if persistent

**3. Keyboard Not Working**

**Solutions:**
- Restart laptop
- Check for physical damage or stuck keys
- Try external keyboard to test
- Update keyboard drivers
- Contact IT for replacement if needed

**4. Trackpad Issues**

**Not Responding:**
- Check if trackpad is disabled (Fn key combination)
- Clean trackpad surface
- Update drivers
- Restart laptop
- Contact IT if issue persists

### When to Contact IT

**Contact IT Immediately For:**
- Laptop won''t power on
- Smoke or burning smell
- Physical damage (cracks, water damage)
- Repeated hardware failures
- Warranty issues

**IT Support:**
- Email: helpdesk@powergrid.com
- Phone: x5555
- Include laptop model and issue description',
  'Comprehensive troubleshooting guide for common laptop hardware issues including power, screen, keyboard, and trackpad problems.',
  'Hardware',
  ARRAY['laptop', 'hardware', 'troubleshooting', 'screen', 'keyboard', 'trackpad'],
  'published',
  NOW(),
  NOW()
),
(
  'External Monitor Setup',
  '## Connecting External Monitors

### Single External Monitor

**Connection Steps:**
1. **Identify Ports**
   - HDMI (most common)
   - DisplayPort
   - USB-C/Thunderbolt
   - VGA (older monitors)

2. **Connect Cable**
   - Plug cable into laptop port
   - Connect to monitor
   - Ensure secure connection

3. **Power On**
   - Turn on external monitor
   - Laptop should detect automatically
   - If not, press Windows + P to select display mode

4. **Display Settings**
   - Right-click desktop > Display settings
   - Arrange displays as needed
   - Set primary display
   - Adjust resolution if needed

### Dual Monitor Setup

**Requirements:**
- Laptop with multiple video outputs OR
- USB-C hub with multiple outputs OR
- Docking station

**Setup:**
1. Connect both monitors
2. Windows + P > Extend
3. Arrange in Display settings
4. Drag displays to match physical arrangement

### Troubleshooting

**Monitor Not Detected?**
- Check cable connections
- Try different cable
- Test monitor with another device
- Update graphics drivers
- Restart laptop

**Wrong Resolution?**
- Go to Display settings
- Select monitor
- Choose recommended resolution
- Adjust scaling if needed

**Display Flickering?**
- Check cable quality
- Try different cable
- Update graphics drivers
- Check refresh rate settings

### IT Support
For docking stations or complex setups, contact IT: helpdesk@powergrid.com',
  'Step-by-step guide to connecting and configuring external monitors, including single and dual monitor setups, plus troubleshooting tips.',
  'Hardware',
  ARRAY['monitor', 'display', 'external', 'setup', 'dual', 'hdmi'],
  'published',
  NOW(),
  NOW()
);

-- Account Category Articles
INSERT INTO knowledge_base_articles (title, content, summary, category, tags, status, created_at, updated_at) VALUES
(
  'Password Reset - Self-Service Guide',
  '## Resetting Your Password

### Self-Service Password Reset

**Option 1: Online Portal**
1. Go to: https://password.powergrid.com
2. Enter your username or email
3. Click "Reset Password"
4. Follow email instructions
5. Create new password (must meet requirements)

**Option 2: Security Questions**
1. Visit password reset portal
2. Select "Answer Security Questions"
3. Answer your registered questions
4. Set new password

### Password Requirements

**Your New Password Must:**
- Be at least 12 characters long
- Include uppercase letters (A-Z)
- Include lowercase letters (a-z)
- Include numbers (0-9)
- Include special characters (!@#$%^&*)
- Not be your last 5 passwords
- Not contain your username or name

### After Password Reset

**Update Password On:**
- Your computer (domain login)
- Email client (Outlook)
- Mobile devices
- VPN connections
- Other services using domain credentials

### Account Locked?

**If Your Account is Locked:**
- Wait 15 minutes (auto-unlock)
- Contact IT Helpdesk: helpdesk@powergrid.com
- Call: x5555
- Provide your username and employee ID

### Security Tips
- Never share your password
- Use unique passwords
- Change password every 90 days
- Enable two-factor authentication if available
- Report suspicious activity immediately',
  'Complete guide to resetting your password through self-service portal, including requirements, account unlock procedures, and security tips.',
  'Account',
  ARRAY['password', 'reset', 'account', 'security', 'credentials'],
  'published',
  NOW(),
  NOW()
),
(
  'Account Access Issues',
  '## Troubleshooting Account Access Problems

### Common Access Issues

**1. "Invalid Credentials" Error**

**Solutions:**
- Verify Caps Lock is off
- Check if password has expired
- Try resetting password
- Ensure username is correct (usually email address)
- Contact IT if issue persists

**2. Account Locked**

**Causes:**
- Too many failed login attempts
- Security policy violation
- Suspicious activity detected

**Solutions:**
- Wait 15-30 minutes for auto-unlock
- Contact IT Helpdesk to unlock immediately
- Provide employee ID for verification

**3. Can''t Access Email**

**Troubleshooting:**
- Verify account is not locked
- Check if password is correct
- Try web access: https://mail.powergrid.com
- Clear browser cache and cookies
- Contact IT if still unable to access

**4. VPN Access Denied**

**Solutions:**
- Verify VPN credentials are correct
- Check if account is active
- Ensure you have VPN access permissions
- Try from different network
- Contact IT for access verification

### Account Status Check

**To Verify Account Status:**
- Contact IT Helpdesk
- Provide your username/email
- IT can verify account status and permissions

### Getting Help

**Contact IT Support:**
- Email: helpdesk@powergrid.com
- Phone: x5555
- Include: Username, issue description, error messages

**For Urgent Access Issues:**
- Call IT Helpdesk directly
- Mention "URGENT - Account Access"
- Provide employee ID for faster resolution',
  'Troubleshooting guide for common account access issues including invalid credentials, locked accounts, email access, and VPN problems.',
  'Account',
  ARRAY['account', 'access', 'login', 'credentials', 'locked', 'troubleshooting'],
  'published',
  NOW(),
  NOW()
);

-- Security Category Articles
INSERT INTO knowledge_base_articles (title, content, summary, category, tags, status, created_at, updated_at) VALUES
(
  'Phishing Email Recognition and Reporting',
  '## Identifying and Reporting Phishing Emails

### What is Phishing?

Phishing is a cyber attack that uses fraudulent emails to trick you into revealing sensitive information or clicking malicious links.

### Red Flags - How to Spot Phishing

**1. Suspicious Sender**
- Email from unknown sender
- Sender address doesn''t match company domain
- Generic greeting ("Dear User" instead of your name)
- Urgent or threatening language

**2. Suspicious Content**
- Requests for passwords or personal information
- Unexpected attachments
- Links to unfamiliar websites
- Spelling and grammar errors
- Too good to be true offers

**3. Suspicious Links**
- Hover over links to see actual URL
- URLs that don''t match company website
- Shortened URLs (bit.ly, tinyurl.com)
- Misspelled domain names

### What to Do

**If You Receive a Suspicious Email:**

1. **DO NOT:**
   - Click any links
   - Download attachments
   - Reply to the email
   - Enter any information

2. **DO:**
   - Forward email to: security@powergrid.com
   - Delete the email
   - Report to IT Helpdesk if you clicked anything
   - Change password if you entered credentials

### Reporting Phishing

**Report Immediately:**
- Forward suspicious email to: security@powergrid.com
- Include full email headers if possible
- Describe why it seems suspicious
- Report any actions you took (clicked link, etc.)

### Security Best Practices

- Always verify sender before clicking links
- Check URL before entering credentials
- Use company-approved communication channels
- Keep security software updated
- Report suspicious activity immediately

### If You''ve Been Compromised

**If You Clicked a Phishing Link:**
1. Disconnect from network immediately
2. Contact IT Helpdesk: helpdesk@powergrid.com
3. Change all passwords
4. Run antivirus scan
5. Monitor accounts for suspicious activity',
  'Comprehensive guide to identifying phishing emails, including red flags, reporting procedures, and what to do if compromised.',
  'Security',
  ARRAY['phishing', 'security', 'email', 'cybersecurity', 'fraud', 'reporting'],
  'published',
  NOW(),
  NOW()
),
(
  'Two-Factor Authentication Setup',
  '## Setting Up Two-Factor Authentication (2FA)

### What is 2FA?

Two-Factor Authentication adds an extra layer of security by requiring a second verification method in addition to your password.

### Benefits

- Protects against password theft
- Prevents unauthorized access
- Required for sensitive systems
- Company security policy compliance

### Setup Instructions

**1. Access 2FA Portal**
- Go to: https://security.powergrid.com/2fa
- Login with your credentials
- Navigate to "Security Settings"

**2. Choose Authentication Method**

**Option A: Mobile App (Recommended)**
- Download authenticator app (Google Authenticator, Microsoft Authenticator)
- Scan QR code displayed on screen
- Enter verification code to confirm

**Option B: SMS**
- Enter your mobile phone number
- Verify with code sent via SMS
- Save backup codes securely

**Option C: Email**
- Enter backup email address
- Verify with code sent to email
- Less secure than app or SMS

**3. Complete Setup**
- Test 2FA with a login
- Save backup codes in secure location
- Enable on all devices you use

### Using 2FA

**When Logging In:**
1. Enter username and password
2. Enter 2FA code from your device
3. Click "Verify" or "Login"

**If You Lose Access:**
- Use backup codes
- Contact IT Helpdesk for recovery
- Provide employee ID for verification

### Troubleshooting

**Code Not Working?**
- Check device time is synchronized
- Ensure code hasn''t expired (30 seconds)
- Generate new code
- Contact IT if persistent issues

**Lost Device?**
- Use backup codes immediately
- Contact IT to reset 2FA
- Set up new device
- Revoke access from old device

### IT Support
For 2FA setup assistance: helpdesk@powergrid.com or x5555',
  'Complete guide to setting up and using Two-Factor Authentication, including setup methods, usage instructions, and troubleshooting.',
  'Security',
  ARRAY['2fa', 'two-factor', 'authentication', 'security', 'mfa', 'verification'],
  'published',
  NOW(),
  NOW()
);

-- Update view counts to simulate some usage (optional)
UPDATE knowledge_base_articles 
SET view_count = FLOOR(RANDOM() * 100) + 10,
    helpful_count = FLOOR(RANDOM() * 30) + 5
WHERE status = 'published';

