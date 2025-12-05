# Multi-Language Support (i18n) Setup Guide

This document explains how to set up and use the multi-language support system in TickIT.

## Overview

The application now supports multiple languages with a database-driven translation system. Currently supported languages:
- **English (en)** - Default
- **Hindi (hi)**

## Database Setup

### 1. Run Migrations

First, create the translations table:

```bash
# Apply the migration to create translations table
psql -d your_database -f supabase-migrations/create_translations_table.sql
```

### 2. Seed Initial Translations

Populate the translations table with initial English and Hindi translations:

```bash
# Seed initial translations
psql -d your_database -f supabase-migrations/seed_initial_translations.sql
```

## Architecture

### Components

1. **Translation Service** (`src/lib/translationService.js`)
   - Loads translations from the database
   - Caches translations for performance (5-minute cache)
   - Handles batch operations

2. **Language Context** (`src/contexts/LanguageContext.jsx`)
   - Manages current language state
   - Provides translations throughout the app
   - Persists language preference in localStorage

3. **Language Toggle** (`src/components/LanguageToggle.jsx`)
   - UI component for switching languages
   - Two variants: `default` (button group) and `dropdown`

4. **Translation Hook** (`useTranslation`)
   - Simple hook to access translations in components

## Usage

### Using Translations in Components

```jsx
"use client";

import { useTranslation } from "@/contexts/LanguageContext";

export default function MyComponent() {
  const { t } = useTranslation();

  return (
    <div>
      <h1>{t("dashboard.title")}</h1>
      <p>{t("dashboard.welcome")}</p>
      <button>{t("common.save")}</button>
    </div>
  );
}
```

### Adding Language Toggle to a Page

```jsx
"use client";

import { LanguageToggle } from "@/components/LanguageToggle";

export default function MyPage() {
  return (
    <div>
      <div className="flex justify-end p-4">
        <LanguageToggle variant="dropdown" />
      </div>
      {/* Rest of your page */}
    </div>
  );
}
```

### Translation Key Structure

Translation keys follow a hierarchical structure:

```
{context}.{element}
```

Examples:
- `dashboard.title` - Dashboard page title
- `tickets.create` - Create ticket button
- `common.save` - Save button (common UI element)
- `auth.login` - Login button

### Adding New Translations

#### 1. Via Database (Recommended)

Insert translations directly into the database:

```sql
INSERT INTO translations (key, language, translation, context) VALUES
('my.new.key', 'en', 'English Text', 'my_page'),
('my.new.key', 'hi', 'हिंदी पाठ', 'my_page')
ON CONFLICT (key, language) DO UPDATE 
SET translation = EXCLUDED.translation;
```

#### 2. Via Seed Script

Add new translations to `supabase-migrations/seed_initial_translations.sql`:

```sql
-- My New Translations
('my.new.key', 'en', 'English Text', 'my_page'),
('my.new.key', 'hi', 'हिंदी पाठ', 'my_page'),
```

Then re-run the seed script or insert manually.

## Adding New Languages

To add a new language (e.g., Tamil):

1. Add language to `LanguageToggle.jsx`:

```jsx
const languages = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "hi", name: "Hindi", nativeName: "हिंदी" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்" }, // New
];
```

2. Add translations for the new language to the database:

```sql
INSERT INTO translations (key, language, translation, context) VALUES
('dashboard.title', 'ta', 'டாஷ்போர்டு', 'dashboard'),
-- ... more translations
```

3. Clear translation cache (or wait 5 minutes for auto-expiry)

## Best Practices

1. **Use Descriptive Keys**: Use clear, hierarchical keys like `dashboard.stats.total_tickets` instead of `t1`

2. **Group by Context**: Use the `context` field to group related translations (e.g., 'dashboard', 'tickets', 'auth')

3. **Provide Fallbacks**: Always provide fallback text in English for missing translations:
   ```jsx
   {t("my.key", "Default English Text")}
   ```

4. **Cache Considerations**: Translations are cached for 5 minutes. After adding new translations, clear cache:
   ```javascript
   import { clearTranslationCache } from "@/lib/translationService";
   clearTranslationCache();
   ```

5. **English as Default**: For English, the translation key itself is returned (since keys are in English). This avoids unnecessary database lookups.

## Translation Key Naming Convention

- Use lowercase with underscores: `dashboard_welcome_message`
- Use dot notation for hierarchy: `dashboard.stats.total`
- Group by page/feature: `tickets.*`, `dashboard.*`, `auth.*`
- Common UI elements: `common.*`

## Performance

- Translations are cached for 5 minutes
- English (default) doesn't require database lookups
- Batch loading available for multiple languages
- Indexes on `key` and `language` columns for fast lookups

## Database Schema

```sql
CREATE TABLE translations (
  id UUID PRIMARY KEY,
  key TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  translation TEXT NOT NULL,
  context TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  UNIQUE(key, language)
);
```

## Example: Updating Landing Page

```jsx
"use client";

import { useTranslation } from "@/contexts/LanguageContext";
import { LanguageToggle } from "@/components/LanguageToggle";

export default function LandingPage() {
  const { t } = useTranslation();

  return (
    <div>
      <header>
        <LanguageToggle />
        <nav>
          <a href="#about">{t("nav.company")}</a>
          <a href="#services">{t("nav.services")}</a>
          <button>{t("nav.login")}</button>
        </nav>
      </header>
      <main>
        <h1>{t("header.title")}</h1>
        <p>{t("header.description")}</p>
      </main>
    </div>
  );
}
```

## Troubleshooting

### Translations Not Loading
- Check database connection
- Verify translations exist in database for selected language
- Clear browser cache and localStorage
- Check browser console for errors

### Missing Translations
- Ensure translation key exists in database
- Check language code matches exactly ('en', 'hi')
- Verify RLS policies allow reading translations

### Cache Issues
- Wait 5 minutes for cache expiry
- Call `clearTranslationCache()` programmatically
- Hard refresh browser (Ctrl+Shift+R / Cmd+Shift+R)

## Next Steps

1. Add translations for all existing UI text
2. Update landing page to use translations
3. Add language toggle to all dashboards
4. Consider adding more languages (Tamil, Bengali, etc.)
5. Add translation management UI for admins




