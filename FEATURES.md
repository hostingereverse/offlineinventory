# Enhanced Features

## 1. Order ID Normalization

The system now automatically normalizes order IDs to a consistent format:

### Rules:
- **Format**: `E####` (E followed by 4 digits)
- **Prefix Ignored**: Order IDs like `25891-206` will extract `206` and convert to `E0206`
- **Auto-padding**: Numbers are padded with zeros (206 → E0206, 1206 → E1206)
- **Already Normalized**: If order ID already starts with `E`, it's kept as-is

### Examples:
- `25891-206` → `E0206`
- `25891-1206` → `E1206`
- `E1168` → `E1168` (already normalized)
- `206` → `E0206`

### How It Works:
- When uploading sales data, order IDs are automatically normalized
- When searching for orders, both original and normalized formats are matched
- Prevents duplicate orders with different ID formats

## 2. WhatsApp Sales Message Parser

The system can now parse WhatsApp sales messages in this format:

```
Offline order : E1168
Name: subhram patel
Contact: 8144420013
Email: subhram336@gmail.com
Billing address: new elegance mens pg, 4th cross road, chandra reddy layout, s t bed layout, ejipura, 560047
Product: Neo 2 fly more combo 
Price: 63500 (manikandan jhon punith)
Delivered at HSR
```

### Extracted Fields:
- **Order ID**: Automatically normalized (e.g., `E1168` or `25891-206` → `E0206`)
- **Customer Name**: Full name
- **Contact**: Phone number (10+ digits)
- **Email**: Email address
- **Billing Address**: Full address (supports multi-line)
- **Product Name**: Product name (auto-matched with inventory)
- **Price**: Total amount
- **Delivery Location**: Where the order was delivered
- **Notes**: Additional information in parentheses

### Usage:
1. Export WhatsApp messages to a `.txt` file
2. Upload the file via the Upload page
3. System automatically detects WhatsApp format and parses it
4. Creates sales records with all extracted information

## 3. Enhanced LLM Analytics

The analytics system now uses advanced LLM (Large Language Model) for better query understanding:

### Improvements:
- **Better Model**: Uses GPT-4o-mini for improved SQL generation
- **Context-Aware**: Includes sample data for better understanding
- **Smarter Queries**: Handles complex questions with JOINs and aggregations
- **Error Handling**: Falls back to keyword matching if LLM fails

### Example Queries:
- "Show me all orders from last month"
- "What's the total revenue by product category?"
- "Find customers who ordered more than 3 times"
- "Show low stock items with their supplier information"
- "Calculate average order value by month"

### Setup:
Add your OpenAI API key to `.env`:
```
OPENAI_API_KEY=your_key_here
```

## 4. Smart Product Matching

When uploading sales data:
- **Fuzzy Matching**: Finds products even with slight name variations
- **Case-Insensitive**: Matches regardless of capitalization
- **Partial Matching**: Matches if product name contains the search term
- **Auto-Linking**: Automatically links sales to inventory items

## 5. Duplicate Prevention

- **Order ID Checking**: Prevents duplicate orders with same normalized ID
- **Update Instead of Insert**: If order exists, updates it instead of creating duplicate
- **Normalized Matching**: Matches orders even with different ID formats

## Technical Details

### Order ID Normalization Algorithm:
```javascript
// Input: "25891-206"
// Step 1: Extract suffix after dash → "206"
// Step 2: Extract digits → "206"
// Step 3: Parse to number → 206
// Step 4: Pad to 4 digits → "0206"
// Step 5: Add "E" prefix → "E0206"
```

### WhatsApp Parser Features:
- Multi-line address support
- Phone number extraction (10+ digits)
- Email validation
- Price extraction with notes
- Delivery location detection

### LLM Integration:
- Uses OpenAI GPT-4o-mini model
- Temperature: 0.1 (for consistent SQL)
- Max tokens: 500
- Includes database schema and sample data in prompt
- Validates SQL before execution

