# Troubleshooting Guide

## Servers Not Starting?

### Step 1: Check Dependencies
Make sure all dependencies are installed:
```cmd
npm run install:all
```

### Step 2: Initialize Database
```cmd
npm run db:migrate
```

### Step 3: Check for Errors

**Option A: Use the helper script**
```cmd
START_SERVERS.bat
```

**Option B: Start manually in separate terminals**

Terminal 1 (Backend):
```cmd
cd "D:\Local Inventory"
node backend/server.js
```

Terminal 2 (Frontend):
```cmd
cd "D:\Local Inventory\frontend"
npm run dev
```

### Step 4: Check Status
```cmd
CHECK_STATUS.bat
```

## Common Issues

### Port Already in Use
If you see "port already in use" error:
1. Close any other applications using ports 3000 or 3001
2. Or change ports in:
   - Frontend: `frontend/vite.config.js` (change port: 3000)
   - Backend: Create `.env` file with `PORT=3002`

### Module Not Found
```cmd
npm install
cd frontend
npm install
cd ..
```

### Database Errors
Delete the `data` folder and run:
```cmd
npm run db:migrate
```

### PowerShell Issues
If `npm run dev` doesn't work, use the batch files:
```cmd
START_SERVERS.bat
```

## Verify Installation

1. Check if `node_modules` exists in root and `frontend` folder
2. Check if `data/inventory.db` exists
3. Check Node.js version: `node --version` (should be 18+)

## Direct Links

Once servers are running:
- **Main App**: http://localhost:3000
- **API Health**: http://localhost:3001/api/health

