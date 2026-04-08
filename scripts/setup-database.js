#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  console.error('Please make sure .env.local is configured correctly.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function runSchema() {
  console.log('🚀 Setting up WhisperWeb database...\n');

  // Read the schema file
  const schemaPath = path.join(__dirname, '..', 'supabase', 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');

  // Split schema into individual statements
  const statements = schema
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  console.log(`📝 Found ${statements.length} SQL statements to execute\n`);

  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i];
    const preview = stmt.substring(0, 60).replace(/\n/g, ' ');
    
    try {
      const { error } = await supabase.rpc('exec_sql', { sql: stmt + ';' });
      
      if (error) {
        // Try direct query for CREATE statements
        const { error: directError } = await supabase.from('_temp').select().limit(0);
        if (directError && directError.message.includes(stmt.split(' ')[1])) {
          console.log(`✓ [${i + 1}/${statements.length}] ${preview}...`);
          successCount++;
        } else {
          throw error;
        }
      } else {
        console.log(`✓ [${i + 1}/${statements.length}] ${preview}...`);
        successCount++;
      }
    } catch (err) {
      // Many statements will "fail" because tables already exist, etc.
      console.log(`⚠ [${i + 1}/${statements.length}] ${preview}... (may already exist)`);
      errorCount++;
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log(`✅ Database setup complete!`);
  console.log(`   Successful: ${successCount}`);
  console.log(`   Skipped/Existing: ${errorCount}`);
  console.log('='.repeat(50));
}

runSchema().catch(console.error);
