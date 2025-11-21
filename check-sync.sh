#!/bin/bash
echo "🔍 GLPI Sync Health Check"
echo "========================"
echo ""

echo "1️⃣  Checking environment variables..."
if [ -f .env.local ]; then
  echo "   ✅ .env.local file exists"
  source .env.local 2>/dev/null
  [ -n "$GLPI_BASE_URL" ] && echo "   ✅ GLPI_BASE_URL set" || echo "   ❌ GLPI_BASE_URL missing"
  [ -n "$NEXT_PUBLIC_SUPABASE_URL" ] && echo "   ✅ SUPABASE_URL set" || echo "   ❌ SUPABASE_URL missing"
else
  echo "   ❌ .env.local file not found"
fi
echo ""

echo "2️⃣  Checking sync config table..."
npm run migrate:sync-config 2>&1 | grep -E "(✅|⚠️|❌)" | head -5
echo ""

echo "3️⃣  Quick sync test (5 tickets)..."
echo "   Run: npm run sync:glpi:test -- --max-tickets 5"
echo ""

echo "4️⃣  Check Supabase for synced tickets:"
echo "   Run this SQL in Supabase SQL Editor:"
echo "   SELECT id, name, status_label, updated_at FROM ticket_details ORDER BY updated_at DESC LIMIT 5;"
echo ""

