import { getDatabase } from '../db/database.js';

const db = getDatabase();

console.log('Adding new columns to sales table...');

try {
  // Add new columns if they don't exist
  db.exec(`
    -- Add advance_paid column
    ALTER TABLE sales ADD COLUMN advance_paid REAL DEFAULT 0;
    
    -- Add pending_amount column (balance)
    ALTER TABLE sales ADD COLUMN pending_amount REAL DEFAULT 0;
    
    -- Add delivery_point column
    ALTER TABLE sales ADD COLUMN delivery_point TEXT;
  `);
  
  console.log('✅ New columns added successfully!');
  console.log('   - advance_paid (REAL)');
  console.log('   - pending_amount (REAL)');
  console.log('   - delivery_point (TEXT)');
} catch (error) {
  // Columns might already exist, check and handle gracefully
  if (error.message.includes('duplicate column')) {
    console.log('⚠️  Some columns may already exist. Checking...');
    
    // Check which columns exist
    const columns = db.prepare("PRAGMA table_info(sales)").all();
    const columnNames = columns.map(c => c.name);
    
    if (!columnNames.includes('advance_paid')) {
      db.exec('ALTER TABLE sales ADD COLUMN advance_paid REAL DEFAULT 0;');
      console.log('✅ Added advance_paid column');
    }
    
    if (!columnNames.includes('pending_amount')) {
      db.exec('ALTER TABLE sales ADD COLUMN pending_amount REAL DEFAULT 0;');
      console.log('✅ Added pending_amount column');
    }
    
    if (!columnNames.includes('delivery_point')) {
      db.exec('ALTER TABLE sales ADD COLUMN delivery_point TEXT;');
      console.log('✅ Added delivery_point column');
    }
    
    console.log('✅ Migration completed!');
  } else {
    console.error('❌ Error:', error.message);
    throw error;
  }
}

