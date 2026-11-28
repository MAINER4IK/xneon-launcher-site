import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://mlowbrmmwypuszvowcuy.supabase.co';
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1sb3dicm1td3lwdXN6dm93Y3V5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NzAyNDc3MywiZXhwIjoyMDkyNjAwNzczfQ.nhKdwIJGzjGasB5fe4Z8gAag0DpzZv5no-Py3eNMBvI';

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function check() {
  console.log('Testing Supabase connection...');
  const { data, error } = await supabase.from('articles').select('count', { count: 'exact', head: true });
  if (error) {
    console.log('Articles table query result:', error.message);
  } else {
    console.log('Articles table exists! Count:', data);
  }

  // Check storage buckets
  const { data: buckets, error: bError } = await supabase.storage.listBuckets();
  if (bError) {
    console.log('Storage buckets query error:', bError.message);
  } else {
    console.log('Existing buckets:', buckets.map(b => b.name));
  }
}

check();
