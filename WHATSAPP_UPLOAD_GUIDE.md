# WhatsApp Sales Message Upload Guide

## Format Example

Your WhatsApp sales messages should follow this format:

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

## Step-by-Step Instructions

### 1. Export WhatsApp Messages
- Open WhatsApp Web or Desktop
- Select the conversation with sales messages
- Copy the messages to a text file (`.txt`)
- Save the file

### 2. Upload to System
1. Go to the **Upload** page in the application
2. Select **"Sales"** as the data type (or use "Auto-detect")
3. Click **"Select File"** and choose your `.txt` file
4. Click **"Upload File"**

### 3. What Gets Extracted

The system automatically extracts:
- ✅ **Order ID**: Normalized to format like `E1168` or `E0206`
- ✅ **Customer Name**: Full name
- ✅ **Contact**: Phone number
- ✅ **Email**: Email address
- ✅ **Billing Address**: Complete address
- ✅ **Product**: Product name (auto-matched with inventory)
- ✅ **Price**: Total amount
- ✅ **Delivery Location**: Where delivered
- ✅ **Notes**: Additional info (from price line)

### 4. Order ID Normalization

The system automatically normalizes order IDs:

| Input | Output | Explanation |
|-------|--------|-------------|
| `25891-206` | `E0206` | Extracts suffix, pads to 4 digits |
| `25891-1206` | `E1206` | Extracts suffix, no padding needed |
| `E1168` | `E1168` | Already normalized, kept as-is |
| `206` | `E0206` | Adds E prefix, pads to 4 digits |

### 5. Product Matching

The system tries to match products with your inventory:
- **Exact Match**: Matches product name exactly
- **Fuzzy Match**: Matches if product name contains the text
- **Case-Insensitive**: Ignores capitalization

If no match is found, the sale is still created but without product link.

## Multiple Messages

You can upload multiple sales messages in one file. Separate them with blank lines:

```
Offline order : E1168
Name: subhram patel
...

Offline order : E1169
Name: another customer
...
```

## Tips

1. **Consistent Format**: Keep the same format for all messages
2. **Order ID**: Can be `E####` format or `####-###` format
3. **Product Names**: Use exact product names from inventory for best matching
4. **Address**: Can span multiple lines - system handles it
5. **Price Notes**: Information in parentheses after price goes to notes field

## Troubleshooting

### Order Not Created
- Check if order ID format is correct
- Verify the message format matches the example
- Check if order already exists (system updates instead of creating duplicates)

### Product Not Matched
- Verify product name exists in inventory
- Check for typos in product name
- Product matching is case-insensitive and fuzzy

### Missing Fields
- Some fields are optional (Contact, Email, Delivery Location)
- Order ID and Product are most important
- Price is required for sales records

