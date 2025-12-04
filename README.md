# Local Inventory Management System

A modern, full-featured inventory management application built to run entirely locally. Manage your inventory, track sales, handle suppliers, and analyze data with AI-powered analytics.

## 🚀 Features

### Core Functionality
- **Inventory Management**: Track products, stock levels, categories, and suppliers
- **Sales Tracking**: Record orders, customers, payments, and delivery information
- **Supplier Management**: Maintain supplier contacts and information
- **Low Stock Alerts**: Automatic notifications for items below minimum stock levels

### Advanced Features
- **File Upload**: Import data from CSV, Excel (.xlsx), or smart TXT files
- **Smart Text Parser**: Automatically extracts order data from unstructured text
- **AI Analytics**: Natural language queries to analyze your data (requires OpenAI API key)
- **Template Generation**: Download CSV/Excel templates for data import
- **Web Scraping**: Scrape product prices from everse.in (optional)

## 🛠️ Tech Stack

### Frontend
- **React 18** with Vite
- **Tailwind CSS** for styling
- **React Router** for navigation
- **Chart.js** for visualizations
- **Lucide React** for icons

### Backend
- **Node.js** with Express
- **SQLite** (better-sqlite3) for database
- **Multer** for file uploads
- **XLSX** for Excel parsing
- **Cheerio** for web scraping
- **OpenAI API** for AI analytics (optional)

## 📦 Installation

### Prerequisites
- Node.js 18+ and npm
- Windows, macOS, or Linux

### Setup Steps

1. **Install dependencies**:
```bash
npm run install:all
```

2. **Set up LLM for AI Analytics** (choose one):

**Option A: Ollama (Recommended - Local & Unlimited)**
```bash
SETUP_OLLAMA.bat
```

**Option B: Groq (Free API)**
```bash
SETUP_GROQ.bat
```

See `LLM_SETUP.md` for detailed instructions.

3. **Initialize database**:
```bash
npm run db:migrate
```

4. **Start the application**:
```bash
npm run dev
```

This will start:
- Backend server on `http://localhost:3001`
- Frontend dev server on `http://localhost:3000`

## 📖 Usage

### Accessing the Application
Open your browser and navigate to `http://localhost:3000`

### Adding Data

1. **Manual Entry**: Use the "Add" buttons on each page to create new records
2. **File Upload**: 
   - Download templates from the Upload page
   - Fill in your data
   - Upload CSV, Excel, or TXT files
   - The system will auto-detect the data type

### Smart Text Parser

The system can extract data from unstructured text files. Examples:

```
Order ID: ORD-2025-001 | Price: 1299 | Email: john@company.com | Delivered in 4 days
ORD-2025-002 paid 899 via UPI john.doe@gmail.com
Supplier: ABC Electronics | Purchase Rate: 850 | Qty: 50
```

### AI Analytics

Ask natural language questions like:
- "Show low stock items"
- "What is the total revenue?"
- "Show top selling products"
- "Forecast sales for next month"

*Note: Requires OpenAI API key in `.env` file*

## 📁 Project Structure

```
.
├── backend/
│   ├── db/
│   │   └── database.js          # Database setup and schema
│   ├── routes/
│   │   ├── inventory.js         # Inventory CRUD operations
│   │   ├── sales.js             # Sales CRUD operations
│   │   ├── suppliers.js         # Suppliers CRUD operations
│   │   ├── upload.js            # File upload and parsing
│   │   ├── analytics.js         # AI analytics queries
│   │   ├── scrape.js            # Web scraping
│   │   └── templates.js         # Template generation
│   ├── utils/
│   │   └── textParser.js        # Smart text parsing
│   ├── uploads/                 # Uploaded files (temporary)
│   └── server.js                # Express server
├── frontend/
│   ├── src/
│   │   ├── components/          # React components
│   │   ├── pages/               # Page components
│   │   ├── App.jsx              # Main app component
│   │   └── main.jsx             # Entry point
│   └── package.json
├── data/                        # SQLite database (auto-created)
├── package.json
└── README.md
```

## 🔧 Configuration

### Database
The SQLite database is automatically created in `./data/inventory.db` on first run.

### API Endpoints

- `GET /api/inventory` - List all inventory items
- `POST /api/inventory` - Create new item
- `PUT /api/inventory/:id` - Update item
- `DELETE /api/inventory/:id` - Delete item
- `GET /api/sales` - List all sales
- `POST /api/sales` - Create new sale
- `GET /api/suppliers` - List all suppliers
- `POST /api/upload` - Upload file
- `POST /api/analytics/query` - AI analytics query
- `GET /api/templates/:type` - Download template

## 🎨 UI Features

- **Modern Design**: Clean, responsive interface built with Tailwind CSS
- **Dark Mode Ready**: Easy to extend with dark mode support
- **Mobile Responsive**: Works on all screen sizes
- **Real-time Updates**: Instant feedback on all operations

## 🔒 Data Storage

All data is stored locally in SQLite database:
- No cloud services required
- Complete data privacy
- Fast and reliable
- Easy to backup (just copy the `.db` file)

## 🚀 Production Build

To build for production:

```bash
# Build frontend
npm run build

# The frontend build will be in frontend/dist/
# Serve it with your preferred static file server
```

## 📝 Notes

- The database is created automatically on first run
- Uploaded files are processed and then deleted
- AI analytics requires an OpenAI API key (optional feature)
- All timestamps are stored in UTC

## 🤝 Contributing

This is a local application. Feel free to modify and customize for your needs!

## 📄 License

MIT License - Use freely for personal or commercial projects.

