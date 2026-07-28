const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 5000;
const DATA_FILE = path.join(__dirname, "receipts.json");

app.use(cors());
app.use(express.json());

// Helper: read/write JSON "database"
function readReceipts() {
  if (!fs.existsSync(DATA_FILE)) return [];
  const raw = fs.readFileSync(DATA_FILE, "utf-8");
  return raw ? JSON.parse(raw) : [];
}

function writeReceipts(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// GET all receipts (supports ?category= and ?search=)
app.get("/api/receipts", (req, res) => {
  let receipts = readReceipts();
  const { category, search } = req.query;

  if (category) {
    receipts = receipts.filter(
      (r) => r.category.toLowerCase() === category.toLowerCase()
    );
  }
  if (search) {
    receipts = receipts.filter((r) =>
      r.store.toLowerCase().includes(search.toLowerCase())
    );
  }
  res.json(receipts);
});

// GET single receipt
app.get("/api/receipts/:id", (req, res) => {
  const receipts = readReceipts();
  const receipt = receipts.find((r) => r.id === req.params.id);
  if (!receipt) return res.status(404).json({ error: "Not found" });
  res.json(receipt);
});

// POST new receipt
app.post("/api/receipts", (req, res) => {
  const { store, amount, date, category, notes } = req.body;

  if (!store || !amount || !date) {
    return res.status(400).json({ error: "store, amount, date are required" });
  }

  const receipts = readReceipts();
  const newReceipt = {
    id: Date.now().toString(),
    store,
    amount: parseFloat(amount),
    date,
    category: category || "Uncategorized",
    notes: notes || "",
    createdAt: new Date().toISOString(),
  };

  receipts.push(newReceipt);
  writeReceipts(receipts);
  res.status(201).json(newReceipt);
});

// PUT update receipt
app.put("/api/receipts/:id", (req, res) => {
  const receipts = readReceipts();
  const index = receipts.findIndex((r) => r.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Not found" });

  receipts[index] = { ...receipts[index], ...req.body };
  writeReceipts(receipts);
  res.json(receipts[index]);
});

// DELETE receipt
app.delete("/api/receipts/:id", (req, res) => {
  let receipts = readReceipts();
  const exists = receipts.some((r) => r.id === req.params.id);
  if (!exists) return res.status(404).json({ error: "Not found" });

  receipts = receipts.filter((r) => r.id !== req.params.id);
  writeReceipts(receipts);
  res.json({ message: "Deleted" });
});

// GET summary/stats
app.get("/api/summary", (req, res) => {
  const receipts = readReceipts();
  const total = receipts.reduce((sum, r) => sum + r.amount, 0);
  const byCategory = {};
  receipts.forEach((r) => {
    byCategory[r.category] = (byCategory[r.category] || 0) + r.amount;
  });
  res.json({ total, count: receipts.length, byCategory });
});

app.listen(PORT, () => {
  console.log(`Smart Receipt Organizer backend running at http://localhost:${PORT}`);
});
