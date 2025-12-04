# Inventory Update Guide

## ✅ Feature Overview

Update inventory stock quantities from daily text files with automatic product name matching.

## 📝 Supported Format

```
Category Name

1. Product Name - Quantity
2. Product Name - Quantity
...
```

### Example:

```
Drones 

1. Neo 2 Motion Combo - 04

2. Neo 2 Combo(Drone Only )- 01

3. Mini 5 Pro with RC N3 Combo - 01

4. Neo 2 Combo - 08

5. Avata 2 Combo - 01

6. Mini 3 Combo - 01

 Handheld/ Mic / Camera 

1. Mobile 7P - 04

2. Mobile 7 - 06

3. Mic Mini - 20

4. Mic 2 -01

5. Mic 3 - 25

6. Pocket 3 Combo - 01

7. Insta 360 X 5 - 02

8. Mic Mici Transmitter - 01
```

## 🎯 How It Works

### 1. Parsing
- Detects category headers (lines without number prefix)
- Extracts product names and quantities from numbered lines
- Handles variations in spacing and formatting

### 2. Product Matching
The system uses intelligent fuzzy matching:

**Strategy 1: Exact Match**
- Case-insensitive exact match
- Trims whitespace

**Strategy 2: Contains Match**
- Checks if product name contains the search term

**Strategy 3: Word-Based Match**
- Matches all key words from the product name

**Strategy 4: Key Term Extraction**
- Extracts model numbers (Neo, Mini, Mobile, etc.)
- Matches based on model + number combination

### 3. Update Process
- **Found Products**: Updates `stock_quantity` and optionally `category`
- **Not Found Products**: 
  - Option 1: Report as "not found" (default)
  - Option 2: Create new product (if "Create new" is enabled)

## 🚀 Usage

### Method 1: Upload Text File

1. Go to **"Update Inventory"** page
2. Click **"Select File"** or drag & drop a `.txt` file
3. Check **"Create new products if not found"** (optional)
4. Click **"Update Inventory from File"**

### Method 2: Paste Text

1. Go to **"Update Inventory"** page
2. Paste your inventory text in the text area
3. Check **"Create new products if not found"** (optional)
4. Click **"Update Inventory"**

## 📊 Results Display

After processing, you'll see:

### Summary
- **Total Items**: Total products in the update
- **Updated**: Successfully updated existing products
- **Created**: New products created (if enabled)
- **Not Found**: Products that couldn't be matched
- **Errors**: Processing errors

### Detailed Results Table
Shows for each product:
- Product Name
- Status (updated/created/not_found/error)
- Matched With (which inventory product it matched)
- Old Quantity (previous stock)
- New Quantity (updated stock)

## 💡 Matching Examples

| Update Text | Matches With | Reason |
|------------|-------------|--------|
| `Neo 2 Motion Combo` | `Neo 2 Motion Combo` | Exact match |
| `Neo 2 Combo(Drone Only)` | `Neo 2 Combo` | Contains match |
| `Mini 5 Pro with RC N3 Combo` | `Mini 5 Pro Combo` | Word-based match |
| `Mobile 7P` | `DJI Mobile 7P` | Contains match |
| `Mic Mini` | `DJI Mic Mini` | Contains match |

## ⚙️ Options

### Create New Products
- **Unchecked** (default): Only update existing products, report not found
- **Checked**: Create new products if they don't exist in inventory

When creating new products:
- Product name: From update text
- Category: From category header (if provided)
- Stock quantity: From update text
- Min stock level: Default 10

## 🔍 Tips for Best Results

1. **Consistent Naming**: Use consistent product names in your inventory
2. **Category Headers**: Include category headers for better organization
3. **Check Results**: Review "Not Found" items to identify naming mismatches
4. **Create New**: Enable "Create new" if you want to add products automatically

## 📁 Files

- **Backend Parser**: `backend/utils/inventoryUpdateParser.js`
- **Backend Route**: `backend/routes/inventory-update.js`
- **Frontend Page**: `frontend/src/pages/InventoryUpdate.jsx`

## 🎨 UI Features

- **Drag & Drop**: Easy file upload
- **Text Input**: Paste directly
- **Example Format**: Click to load example
- **Detailed Results**: See exactly what was updated
- **Color Coding**: 
  - Green: Updated
  - Blue: Created
  - Yellow: Not Found
  - Red: Errors

## 🔄 Daily Workflow

1. Export daily inventory to text file
2. Go to "Update Inventory" page
3. Upload file or paste text
4. Review results
5. Check "Not Found" items and fix naming if needed
6. Re-upload if needed

All set! Your inventory updates are now automated! 🚀

