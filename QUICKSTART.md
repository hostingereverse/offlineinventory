# Quick Start Guide

## Windows Setup (Recommended)

1. **Run the setup script**:
   ```cmd
   setup.bat
   ```

2. **Start the application**:
   ```cmd
   npm run dev
   ```

3. **Open your browser**:
   Navigate to `http://localhost:3000`

## Manual Setup

### Step 1: Install Dependencies

```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### Step 2: Initialize Database

```bash
npm run db:migrate
```

### Step 3: Configure Environment (Optional)

Create a `.env` file in the root directory:

```env
PORT=3001
OPENAI_API_KEY=ysk-proj-qnP8kOhIK8S4Su2y9C7yLBqIg-UOyDMcievsW7190WgQ8KTHF2FYTx0K_d0dlu7wOBg85F9weeT3BlbkFJnCFrEgoXyM_o8FqA1RivJi6pEDNQqnjNqMQSYjgm6QVzujYdZ3wgx3xpZz3z5tfMD83NFCa08A
```

*Note: OpenAI API key is only needed for AI analytics feature*

### Step 4: Start the Application

```bash
npm run dev
```

This starts both:
- Backend API server on `http://localhost:3001`
- Frontend development server on `http://localhost:3000`

## First Steps

1. **Add a Supplier**: Go to Suppliers page → Add Supplier
2. **Add Inventory Items**: Go to Inventory page → Add Item
3. **Record a Sale**: Go to Sales page → Add Sale
4. **View Dashboard**: See overview of your inventory and sales

## File Upload

1. Go to **Upload** page
2. Download a template (CSV or Excel)
3. Fill in your data
4. Upload the file
5. Data will be automatically imported!

## Troubleshooting

### Port Already in Use
If port 3000 or 3001 is already in use, you can change them:
- Frontend: Edit `frontend/vite.config.js` → change `port: 3000`
- Backend: Edit `.env` → change `PORT=3001`

### Database Errors
Delete the `data` folder and run `npm run db:migrate` again to recreate the database.

### Module Not Found
Make sure you've run `npm install` in both root and frontend directories.

## Features Overview

- ✅ **Inventory Management**: Track products, stock, prices
- ✅ **Sales Tracking**: Record orders and customer information
- ✅ **Supplier Management**: Maintain vendor contacts
- ✅ **File Import**: CSV, Excel, and smart TXT parsing
- ✅ **Low Stock Alerts**: Automatic notifications
- ✅ **AI Analytics**: Natural language queries (requires API key)
- ✅ **Template Downloads**: Get CSV/Excel templates

Enjoy your local inventory management system! 🎉

