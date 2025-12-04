# Sales Update Guide

The system can now update existing sales records using order ID as a reference. It supports multiple update formats and automatically detects the format type.

## Supported Update Formats

### Format 1: Full Order Update (WhatsApp Format)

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

**What gets updated:**
- Customer information (name, email, contact)
- Billing address
- Product name (matched with inventory)
- Price
- Delivery location
- Status (set to "completed" if "Delivered at" is mentioned)

---

### Format 2: Shipping Update

```
Update: 43036
Shipped - CX location- Mini 4 pro combo plus
```

**What gets updated:**
- Status → "completed"
- Delivery location (extracted from message)
- Product name (if mentioned)
- Notes (shipping information)

**Variations:**
- `Update: 43036, Shipped - CX location- Product name`
- `Update 43036 Shipped to Mumbai - Product XYZ`
- `43036 Shipped - Location: Delhi`

---

### Format 3: Cancellation Update

```
Update E1000
Order cancelled - amount refunded
```

**What gets updated:**
- Status → "cancelled"
- Notes (cancellation reason and refund info)

**Variations:**
- `Update E1000, Order cancelled`
- `E1000 Cancelled - refunded`
- `Update: E1000 Order canceled amount refunded`

---

## How to Use

### Option 1: Via Sales Update Page

1. Go to **"Update Sales"** page in the navigation
2. Paste your update message(s)
3. Click **"Update Sales"** for single update or **"Bulk Update"** for multiple
4. View results showing what was updated

### Option 2: Via API

**Single Update:**
```bash
POST /api/sales/update
{
  "message": "Update: 43036\nShipped - CX location- Mini 4 pro combo plus"
}
```

**Bulk Update:**
```bash
POST /api/sales/update/bulk
{
  "text": "Update: 43036\nShipped - CX location- Product 1\n\nUpdate E1000\nOrder cancelled"
}
```

---

## Order ID Normalization

The system automatically normalizes order IDs:
- `43036` → `E43036` (if not already normalized)
- `25891-206` → `E0206` (extracts suffix, pads to 4 digits)
- `E1168` → `E1168` (already normalized)

This ensures updates work even if order IDs are in different formats.

---

## Update Logic

### Finding Records
1. Normalize the order ID from the update message
2. Search for exact match
3. Search for normalized match
4. Search for partial match (if needed)

### Updating Records
- **Status**: Updated based on keywords (shipped, delivered, cancelled)
- **Product**: Matched with inventory by name (fuzzy matching)
- **Price**: Updated if mentioned
- **Delivery Location**: Extracted and added to notes
- **Customer Info**: Updated if provided
- **Notes**: Appended (not replaced) to preserve history

### Smart Updates
- Only updates fields that are mentioned in the update message
- Preserves existing data if not mentioned
- Appends notes instead of replacing them
- Updates `updated_at` timestamp automatically

---

## Examples

### Example 1: Shipping Update
**Input:**
```
Update: 43036
Shipped - CX location- Mini 4 pro combo plus
```

**Result:**
- Order ID `E43036` found
- Status updated to "completed"
- Delivery location: "CX location"
- Product matched: "Mini 4 pro combo plus"
- Notes appended: "Shipped - CX location"

---

### Example 2: Cancellation
**Input:**
```
Update E1000
Order cancelled - amount refunded
```

**Result:**
- Order ID `E1000` found
- Status updated to "cancelled"
- Notes appended: "Order cancelled - amount refunded"

---

### Example 3: Full Order Update
**Input:**
```
Offline order : E1168
Name: subhram patel
Email: subhram336@gmail.com
Product: Neo 2 fly more combo 
Price: 63500
Delivered at HSR
```

**Result:**
- Order ID `E1168` found
- Customer name updated
- Email updated
- Product matched and linked
- Price updated
- Status set to "completed"
- Delivery location: "HSR"

---

## Bulk Updates

You can update multiple orders at once by separating messages with blank lines:

```
Update: 43036
Shipped - CX location- Mini 4 pro combo plus

Update E1000
Order cancelled - amount refunded

Offline order : E1168
Name: customer name
Product: Product XYZ
Delivered at Location
```

The system processes each update separately and returns a summary.

---

## Error Handling

### Order Not Found
If an order ID doesn't exist:
- Status: `not_found`
- Message: "Order {ID} not found"
- No changes made

### Parsing Errors
If the update message can't be parsed:
- Status: `error`
- Error message included
- Original record unchanged

---

## Tips

1. **Order ID Format**: Any format works - system normalizes automatically
2. **Multiple Updates**: Use blank lines to separate multiple updates
3. **Product Matching**: Use exact product names for best matching
4. **Status Keywords**: Use "shipped", "delivered", "cancelled" for automatic status detection
5. **Location Format**: Include location after "Shipped" or "Delivered at"

---

## API Response Format

```json
{
  "message": "Processed 2 update(s)",
  "summary": {
    "total": 2,
    "updated": 2,
    "not_found": 0,
    "errors": 0
  },
  "results": [
    {
      "order_id": "E43036",
      "status": "updated",
      "message": "Sale updated successfully",
      "changes": ["status = ?", "notes = ?"],
      "sale": { ... }
    }
  ]
}
```

---

## Integration with Upload

The update functionality works alongside the upload feature:
- **Upload**: Creates new sales records
- **Update**: Modifies existing sales records

Both use the same parsing logic for consistency.

