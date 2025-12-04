import { getDatabase } from '../db/database.js';

const db = getDatabase();

console.log('Adding product approval columns to inventory table...');

try {
  // Add approval status column
  db.exec(`
    ALTER TABLE inventory ADD COLUMN approval_status TEXT DEFAULT 'approved';
    ALTER TABLE inventory ADD COLUMN created_from_upload INTEGER DEFAULT 0;
    ALTER TABLE inventory ADD COLUMN pending_product_name TEXT;
  `);
  
  console.log('✅ New columns added successfully!');
  console.log('   - approval_status (TEXT) - approved/pending');
  console.log('   - created_from_upload (INTEGER) - 0/1');
  console.log('   - pending_product_name (TEXT) - original name from upload');
} catch (error) {
  // Columns might already exist
  if (error.message.includes('duplicate column')) {
    console.log('⚠️  Some columns may already exist. Checking...');
    
    const columns = db.prepare("PRAGMA table_info(inventory)").all();
    const columnNames = columns.map(c => c.name);
    
    if (!columnNames.includes('approval_status')) {
      db.exec('ALTER TABLE inventory ADD COLUMN approval_status TEXT DEFAULT \'approved\';');
      console.log('✅ Added approval_status column');
    }
    
    if (!columnNames.includes('created_from_upload')) {
      db.exec('ALTER TABLE inventory ADD COLUMN created_from_upload INTEGER DEFAULT 0;');
      console.log('✅ Added created_from_upload column');
    }
    
    if (!columnNames.includes('pending_product_name')) {
      db.exec('ALTER TABLE inventory ADD COLUMN pending_product_name TEXT;');
      console.log('✅ Added pending_product_name column');
    }
    
    console.log('✅ Migration completed!');
  } else {
    console.error('❌ Error:', error.message);
    throw error;
  }
}
