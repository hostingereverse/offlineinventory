# Upload Format Guide

The system now supports **3 different sales data formats** for flexible data import.

## Format 1: Standard Sales Format

**Columns:**
- Order id
- Date
- DELIVERY LOCATION
- Product
- Status
- SP (Selling Price)
- CP (Cost Price)
- GST
- SALES PERSON
- REMARKS

**Example CSV:**
```csv
Order id,Date,DELIVERY LOCATION,Product,Status,SP,CP,GST,SALES PERSON,REMARKS
E0206,2025-01-15,HSR,Neo 2 fly more combo,completed,63500,55000,5,John Doe,Delivered on time
E0207,2025-01-16,Bangalore,Product XYZ,pending,5000,4000,5,Jane Smith,Waiting for payment
```

**Features:**
- Order ID normalization (e.g., `25891-206` → `E0206`)
- Extracts selling price (SP) and cost price (CP)
- Includes GST information
- Tracks sales person
- Delivery location support

---

## Format 2: Customer-Focused Format

**Columns:**
- Order ID
- Order Type
- Customer Name
- Customer Mobile
- Product
- Total Price
- Payment Status
- Address

**Example CSV:**
```csv
Order ID,Order Type,Customer Name,Customer Mobile,Product,Total Price,Payment Status,Address
E1168,Offline,subhram patel,8144420013,Neo 2 fly more combo,63500,Paid,new elegance mens pg, 4th cross road
E1169,Online,John Doe,9876543210,Product ABC,5000,Pending,123 Main Street
```

**Features:**
- Customer contact information
- Payment status tracking
- Billing address
- Order type classification

---

## Format 3: WhatsApp Format (Text File)

**Format:**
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

**Features:**
- Natural text format
- Multi-line address support
- Notes in parentheses
- Delivery location
- Auto-normalizes order IDs

**Multiple Messages:**
Separate messages with blank lines:
```
Offline order : E1168
Name: customer 1
...

Offline order : E1169
Name: customer 2
...
```

---

## Upload Instructions

1. **Go to Upload Page**
2. **Select Data Type**: Choose "Sales" or "Auto-detect"
3. **Upload File**: CSV, Excel (.xlsx), or TXT
4. **System automatically detects format** and parses accordingly

## Format Detection

The system automatically detects which format you're using based on:
- Column names (case-insensitive)
- Data structure
- Content patterns

## Order ID Normalization

All formats support order ID normalization:
- `25891-206` → `E0206`
- `1206` → `E1206`
- `E1168` → `E1168` (already normalized)

## Product Matching

Products are automatically matched with inventory:
- Exact match
- Fuzzy match (partial name)
- Case-insensitive

If no match is found, the sale is still created but without product link.

## Tips

1. **Consistent Column Names**: Use exact column names for best results
2. **Order IDs**: Can be in any format - system normalizes automatically
3. **Dates**: Use YYYY-MM-DD format for best compatibility
4. **Prices**: Numbers only (no currency symbols needed)
5. **Multiple Formats**: You can mix formats in different uploads

## Troubleshooting

**"Could not determine data type"**
- Make sure you have at least one recognizable column (Order ID, Product, etc.)
- Try selecting "Sales" explicitly instead of "Auto-detect"

**"Product not matched"**
- Verify product name exists in inventory
- Check for typos
- Product matching is case-insensitive

**"Order ID format error"**
- Any format is accepted - system normalizes automatically
- Check if order already exists (system updates instead of creating duplicates)

