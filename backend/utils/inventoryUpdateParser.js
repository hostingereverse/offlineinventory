/**
 * Inventory Update Parser
 * Parses inventory update text files with format:
 * 
 * Category Name
 * 1. Product Name - Quantity
 * 2. Product Name - Quantity
 * ...
 */

/**
 * Parse inventory update text
 */
export function parseInventoryUpdate(text) {
  if (!text || typeof text !== 'string') {
    return [];
  }

  const lines = text.split('\n').map(l => l.trim()).filter(l => l);
  const results = [];
  let currentCategory = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Check if it's a category header (no number prefix, not a product line)
    if (!line.match(/^\d+\./)) {
      // Could be a category or empty line
      const trimmed = line.trim();
      if (trimmed && !trimmed.match(/^[-=]+$/)) {
        // It's a category header
        currentCategory = trimmed;
        continue;
      }
    }

    // Parse product line: "1. Product Name - Quantity" or "1. Product Name - Quantity"
    // Handle formats like:
    // "1. Neo 2 Motion Combo - 04"
    // "2. Neo 2 Combo(Drone Only )- 01"
    // "3. Mini 5 Pro with RC N3 Combo - 01"
    const productMatch = line.match(/^\d+\.\s*(.+?)\s*-\s*(\d+)/);
    if (productMatch) {
      let productName = productMatch[1].trim();
      const quantity = parseInt(productMatch[2].trim(), 10);

      // Clean up product name
      // Remove extra spaces, normalize parentheses
      productName = productName
        .replace(/\s+/g, ' ') // Multiple spaces to single
        .replace(/\s*\(\s*/g, ' (') // Normalize opening parenthesis
        .replace(/\s*\)\s*/g, ') ') // Normalize closing parenthesis
        .trim();

      // Skip if quantity is invalid
      if (isNaN(quantity) || quantity < 0) {
        continue;
      }

      results.push({
        product_name: productName,
        category: currentCategory || null,
        stock_quantity: quantity,
        original_line: line
      });
    }
  }

  return results;
}

/**
 * Match product name with inventory (fuzzy matching)
 */
export function findMatchingProduct(db, productName) {
  if (!productName) return null;

  const cleanName = productName.toLowerCase().trim();

  // Try exact match (case-insensitive)
  let product = db.prepare(`
    SELECT * FROM inventory 
    WHERE LOWER(TRIM(product_name)) = LOWER(?)
    LIMIT 1
  `).get(cleanName);

  if (product) return product;

  // Try partial match (contains)
  product = db.prepare(`
    SELECT * FROM inventory 
    WHERE LOWER(product_name) LIKE ?
    LIMIT 1
  `).get(`%${cleanName}%`);

  if (product) return product;

  // Try reverse match (inventory name contains search term)
  const words = cleanName.split(/\s+/).filter(w => w.length > 2);
  for (const word of words) {
    product = db.prepare(`
      SELECT * FROM inventory 
      WHERE LOWER(product_name) LIKE ?
      LIMIT 1
    `).get(`%${word}%`);
    
    if (product) return product;
  }

  // Try fuzzy match with key terms
  // Extract key terms (remove common words, numbers, etc.)
  const keyTerms = cleanName
    .replace(/\b(combo|drone|only|with|rc|n3|mini|pro|motion|mobile|mic|pocket|insta|360|x|transmitter|mici)\b/gi, '')
    .trim()
    .split(/\s+/)
    .filter(w => w.length > 2);

  for (const term of keyTerms) {
    product = db.prepare(`
      SELECT * FROM inventory 
      WHERE LOWER(product_name) LIKE ?
      LIMIT 1
    `).get(`%${term}%`);
    
    if (product) return product;
  }

  return null;
}

/**
 * Get all products for matching reference
 */
export function getAllProducts(db) {
  return db.prepare('SELECT id, product_name, category FROM inventory').all();
}

/**
 * Smart product name matching with variations
 * Handles brand names (DJI) and product variations (Combo vs Combo Plus)
 */
export function matchProductName(db, productName) {
  if (!productName) return null;

  // Normalize product name - preserve important variations
  const normalized = productName
    .toLowerCase()
    .replace(/\s+/g, ' ') // Normalize spaces
    .trim();
  
  // Extract brand name (if present)
  const brandMatch = normalized.match(/\b(dji|insta|sony|canon|nikon)\b/i);
  const brand = brandMatch ? brandMatch[1].toLowerCase() : null;
  
  // Remove brand name for matching (we'll add it back)
  const withoutBrand = brand ? normalized.replace(new RegExp(`\\b${brand}\\b`, 'i'), '').trim() : normalized;

  // Try multiple matching strategies
  const strategies = [
    // Strategy 1: Exact match (case-insensitive, trimmed)
    (name) => db.prepare(`
      SELECT * FROM inventory 
      WHERE LOWER(TRIM(product_name)) = LOWER(?)
      AND approval_status = 'approved'
      LIMIT 1
    `).get(name.trim()),

    // Strategy 2: Contains match (with brand awareness)
    (name) => {
      // Try with brand if we detected one
      if (brand) {
        const withBrand = `${brand} ${name}`.trim();
        let result = db.prepare(`
          SELECT * FROM inventory 
          WHERE LOWER(product_name) LIKE ?
          AND approval_status = 'approved'
          LIMIT 1
        `).get(`%${withBrand}%`);
        if (result) return result;
      }
      
      // Try without brand
      return db.prepare(`
        SELECT * FROM inventory 
        WHERE LOWER(product_name) LIKE ?
        AND approval_status = 'approved'
        LIMIT 1
      `).get(`%${name}%`);
    },

    // Strategy 3: Word-based match (all key words present, respects variations)
    (name) => {
      const words = name.split(/\s+/).filter(w => w.length > 2 && !['combo', 'plus', 'with', 'only'].includes(w.toLowerCase()));
      if (words.length === 0) return null;
      
      // Get all approved products
      const allProducts = db.prepare("SELECT * FROM inventory WHERE approval_status = 'approved'").all();
      
      // Score matches - prefer exact word matches, then partial
      let bestMatch = null;
      let bestScore = 0;
      
      for (const product of allProducts) {
        const productNameLower = product.product_name.toLowerCase();
        let score = 0;
        let matchedWords = 0;
        
        for (const word of words) {
          const wordLower = word.toLowerCase();
          // Exact word match gets higher score
          if (productNameLower.includes(` ${wordLower} `) || 
              productNameLower.startsWith(`${wordLower} `) ||
              productNameLower.endsWith(` ${wordLower}`)) {
            score += 2;
            matchedWords++;
          } else if (productNameLower.includes(wordLower)) {
            score += 1;
            matchedWords++;
          }
        }
        
        // All words must match, and check for variations (Combo vs Combo Plus)
        if (matchedWords === words.length) {
          // Check if variations match (e.g., "Combo" vs "Combo Plus")
          const hasCombo = name.toLowerCase().includes('combo');
          const hasPlus = name.toLowerCase().includes('plus');
          const productHasCombo = productNameLower.includes('combo');
          const productHasPlus = productNameLower.includes('plus');
          
          // If both have combo, check plus match
          if (hasCombo && productHasCombo) {
            if (hasPlus === productHasPlus) {
              score += 5; // Perfect variation match
            } else {
              score -= 2; // Variation mismatch
            }
          }
          
          if (score > bestScore) {
            bestScore = score;
            bestMatch = product;
          }
        }
      }
      
      return bestMatch;
    },

    // Strategy 4: Brand-aware matching (DJI is brand, handle variations)
    (name) => {
      // Remove brand names for matching (DJI, etc.)
      const withoutBrand = name.replace(/\b(dji|dji\s+)\b/gi, '').trim();
      
      // Extract model numbers and key terms
      const modelMatch = withoutBrand.match(/(neo|mini|mobile|mic|pocket|insta|avata)\s*(\d+)?/i);
      if (modelMatch) {
        const model = modelMatch[1];
        const number = modelMatch[2] || '';
        const searchTerm = `${model}${number}`;
        
        return db.prepare(`
          SELECT * FROM inventory 
          WHERE LOWER(product_name) LIKE ?
          AND approval_status = 'approved'
          LIMIT 1
        `).get(`%${searchTerm}%`);
      }
      return null;
    },
    
    // Strategy 5: Handle "Combo" vs "Combo Plus" variations (they are different)
    (name) => {
      // Check if name has "Plus" - match exact variations
      if (name.includes('plus')) {
        const withoutPlus = name.replace(/\s*plus\s*/gi, '').trim();
        // Try to find exact match with "Plus"
        const withPlus = db.prepare(`
          SELECT * FROM inventory 
          WHERE LOWER(product_name) LIKE ? AND LOWER(product_name) LIKE ?
          AND approval_status = 'approved'
          LIMIT 1
        `).get(`%${withoutPlus}%`, '%plus%');
        if (withPlus) return withPlus;
      }
      
      // For "Combo" vs "Combo Plus" - they are different products
      // Only match if both have same base name AND same combo type
      const hasCombo = name.includes('combo');
      const hasPlus = name.includes('plus');
      
      if (hasCombo && !hasPlus) {
        // Looking for "Combo" (not Plus) - don't match "Combo Plus"
        const baseName = name.replace(/\s*combo\s*/gi, '').trim();
        if (baseName.length > 3) {
          const result = db.prepare(`
            SELECT * FROM inventory 
            WHERE LOWER(REPLACE(product_name, ' combo', '')) = LOWER(?)
            AND LOWER(product_name) LIKE '%combo%'
            AND LOWER(product_name) NOT LIKE '%plus%'
            AND approval_status = 'approved'
            LIMIT 1
          `).get(baseName);
          if (result) return result;
        }
      }
      
      return null;
    }
  ];

  // Try each strategy
  for (const strategy of strategies) {
    try {
      const result = strategy(normalized);
      if (result) return result;
    } catch (error) {
      // Continue to next strategy
      continue;
    }
  }

  return null;
}

