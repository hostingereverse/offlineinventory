# New Sales Columns Guide

## ✅ New Columns Added

Three new columns have been added to the Sales table:

1. **Advance Paid** (`advance_paid`) - Amount paid in advance
2. **Pending/Balance** (`pending_amount`) - Remaining amount to be paid
3. **Delivery Point** (`delivery_point`) - Pickup/delivery location

## 📊 Database Migration

The columns have been automatically added to your database. Run:

```bash
node backend/scripts/add_sales_columns.js
```

Or they will be added automatically on next server start.

## 📝 Supported Formats

### Format 1: With Timestamp (New)

```
01/12/25, 7:00 pm - Everse.in: Offline order : E1161

Sriram Venkat, Ph: 8884300034, Email: v.sriram.1987@gmail.com, 

Address: BS-1, Sai Akshayam, No. 33, Muthu Mohamed Street, Puzhudivakkam, Chennai 600091

Product: Neo 2 fly more combo 

Price : 64500

Advance : 4500 (Vishal stationary)

Pending : 60000

Need to deliver to chennai pickup point
```

**Extracted Fields:**
- Order ID: `E1161` (normalized)
- Customer Name: `Sriram Venkat`
- Phone: `8884300034`
- Email: `v.sriram.1987@gmail.com`
- Address: Full address
- Product: `Neo 2 fly more combo`
- Price: `64500`
- **Advance Paid: `4500`** ✅
- **Pending Amount: `60000`** ✅
- **Delivery Point: `chennai pickup point`** ✅
- Notes: `Advance: Vishal stationary`

### Format 2: Standard WhatsApp

```
Offline order : E1168
Name: subhram patel
Contact: 8144420013
Email: subhram336@gmail.com
Billing address: new elegance mens pg, 4th cross road
Product: Neo 2 fly more combo 
Price: 63500 (manikandan jhon punith)
Delivered at HSR
```

## 🎯 Column Visibility

All new columns are available in the Sales page with column visibility toggle:

- **Advance Paid**: Shows amount paid in advance (green color)
- **Pending/Balance**: Shows remaining amount (orange if > 0, green if 0)
- **Delivery Point**: Shows pickup/delivery location

## ✏️ Editing

The Sales Modal now includes fields for:
- Advance Paid
- Pending/Balance (auto-calculated if total and advance are provided)
- Delivery Point

## 🔄 Auto-Calculation

When entering:
- **Total Amount** and **Advance Paid** → **Pending/Balance** is auto-calculated
- Formula: `Pending = Total Amount - Advance Paid`

## 📤 Upload Support

All upload formats now support the new columns:

- **Format 1** (Standard): `Advance Paid`, `Pending`, `Delivery Point` columns
- **Format 2** (Customer): Same columns
- **Format 3** (WhatsApp): Parses from text format

## 🔍 Parsing Logic

### Advance Paid
- Looks for: `Advance : 4500` or `Advance: 4500`
- Extracts number value
- Extracts notes from parentheses: `(Vishal stationary)`

### Pending Amount
- Looks for: `Pending : 60000` or `Pending: 60000` or `Balance: 60000`
- Extracts number value

### Delivery Point
- Looks for: `Need to deliver to chennai pickup point`
- Patterns: `deliver to`, `pickup point`, `delivery point`
- Extracts location name

## 💡 Usage Tips

1. **Advance Payment Tracking**: Track partial payments easily
2. **Balance Calculation**: System can auto-calculate or you can enter manually
3. **Delivery Planning**: Track where orders need to be delivered/picked up
4. **Column Customization**: Hide/show columns as needed using the Columns button

## 🎨 UI Features

- **Color Coding**: 
  - Advance Paid: Green (money received)
  - Pending: Orange if > 0, Green if 0 (fully paid)
- **Auto-calculation**: Pending amount calculated automatically
- **Column Toggle**: Show/hide any column including new ones

All features are ready to use! 🚀

