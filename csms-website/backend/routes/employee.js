// routes/employee.js — phiên bản đầy đủ
const router = require('express').Router();
const db     = require('../db');
const auth   = require('../middleware/auth');

router.use(auth(['admin', 'employee']));

// ── Châm hàng lên kệ ──────────────────────────────────────────
router.post('/restock', async (req, res) => {
  const { batchID, quantity } = req.body;
  try {
    await db.query('CALL RestockShelf(?, ?)', [batchID, quantity]);
    res.json({ message: 'Châm hàng thành công' });
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// ── Tra cứu thông tin một lô hàng ─────────────────────────────
router.get('/batch/:batchID', async (req, res) => {
  const [rows] = await db.query(
    `SELECT b.BatchID, p.Name AS ProductName, b.ShelfQuantity,
            b.StockQuantity, b.ExpiryDate,
            GetPromotionalPrice(b.ProductID, CURDATE()) AS SalePrice
     FROM   Batches b
     JOIN   Products p ON b.ProductID = p.ProductID
     WHERE  b.BatchID = ?`,
    [req.params.batchID]
  );
  if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy lô hàng' });
  res.json(rows[0]);
});

// ── Tạo hóa đơn (bước 1) ──────────────────────────────────────
router.post('/invoice/create', async (req, res) => {
  const { customerID, pointsToRedeem } = req.body;
  const employeeID = req.user.employeeID;
  try {
    await db.query('CALL CreateInvoice(?, ?, ?, @inv)', [customerID || null, employeeID, pointsToRedeem || 0]);
    const [[{ InvoiceID }]] = await db.query('SELECT @inv AS InvoiceID');
    res.json({ invoiceID: InvoiceID });
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// ── Thêm sản phẩm vào hóa đơn ────────────────────────────────
router.post('/invoice/add-item', async (req, res) => {
  const { invoiceID, batchID, quantity } = req.body;
  try {
    // Lấy giá khuyến mãi tại thời điểm bán
    const [[product]] = await db.query(
      `SELECT GetPromotionalPrice(b.ProductID, CURDATE()) AS SalePrice,
              p.BasePrice,
              b.ProductID
       FROM   Batches b
       JOIN   Products p ON b.ProductID = p.ProductID
       WHERE  b.BatchID = ?`,
      [batchID]
    );
    if (!product) return res.status(404).json({ message: 'Không tìm thấy lô hàng' });

    const unitPrice       = parseFloat(product.SalePrice);
    const discountApplied = (parseFloat(product.BasePrice) - unitPrice) * quantity;
    const lineTotal       = unitPrice * quantity;

    await db.query(
      `INSERT INTO InvoiceDetails
         (InvoiceID, BatchID, Quantity, UnitPrice, DiscountApplied, LineTotal)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [invoiceID, batchID, quantity, unitPrice, discountApplied > 0 ? discountApplied : 0, lineTotal]
    );
    res.json({ message: 'Đã thêm sản phẩm', unitPrice, lineTotal });
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// ── Chốt hóa đơn (bước 2) ─────────────────────────────────────
router.post('/invoice/finalize', async (req, res) => {
  const { invoiceID } = req.body;
  try {
    const [rows] = await db.query('CALL FinalizeInvoice(?)', [invoiceID]);
    res.json(rows[0][0]);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// ── Tồn kho ───────────────────────────────────────────────────
router.get('/stock', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM vw_StockSummary');
  res.json(rows);
});

// ── Tra cứu khách hàng theo SĐT ──────────────────────────────
router.get('/customer/:phone', async (req, res) => {
  const [rows] = await db.query(
    'SELECT * FROM vw_CustomerLoyalty WHERE Phone = ?',
    [req.params.phone]
  );
  res.json(rows[0] || null);
});

// Thêm khách hàng mới + tạo tài khoản
router.post('/customers', async (req, res) => {
  const { fullName, phone, username, password } = req.body;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [cust] = await conn.query(
      'INSERT INTO Customers (FullName, Phone) VALUES (?, ?)',
      [fullName, phone]
    );

    const hash = await require('bcryptjs').hash(password, 10);
    await conn.query(
      'INSERT INTO Users (CustomerID, Username, PasswordHash, Role) VALUES (?, ?, ?, ?)',
      [cust.insertId, username, hash, 'customer']
    );

    await conn.commit();
    res.json({ message: 'Tạo khách hàng thành công', customerID: cust.insertId });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: err.message });
  } finally { conn.release(); }
});

// ── Nhập lô hàng mới vào kho ──────────────────────────────────
router.post('/batches', async (req, res) => {
  const { productID, supplierID, importDate, expiryDate, stockQuantity, importPrice } = req.body;
  try {
    const [result] = await db.query(
      `INSERT INTO Batches (ProductID, SupplierID, ImportDate, ExpiryDate, StockQuantity, ShelfQuantity, ImportPrice)
       VALUES (?, ?, ?, ?, ?, 0, ?)`,
      [productID, supplierID || null, importDate, expiryDate, stockQuantity, importPrice]
    );
    res.json({ message: 'Nhập kho thành công', batchID: result.insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Lấy danh sách sản phẩm (để chọn khi nhập kho) ────────────
router.get('/products', async (req, res) => {
  const [rows] = await db.query('SELECT ProductID, Name, Unit, BasePrice FROM Products ORDER BY Name');
  res.json(rows);
});

// ── Lấy danh sách nhà cung cấp ────────────────────────────────
router.get('/suppliers', async (req, res) => {
  const [rows] = await db.query('SELECT SupplierID, CompanyName FROM Suppliers ORDER BY CompanyName');
  res.json(rows);
});

// ── Thêm sản phẩm mới ─────────────────────────────────────────
router.post('/products', async (req, res) => {
  const { name, categoryID, basePrice, unit } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO Products (Name, CategoryID, BasePrice, Unit) VALUES (?, ?, ?, ?)',
      [name, categoryID || null, basePrice, unit || '']
    );
    res.json({ message: 'Tạo sản phẩm thành công', productID: result.insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Lấy danh sách danh mục ────────────────────────────────────
router.get('/categories', async (req, res) => {
  const [rows] = await db.query('SELECT CategoryID, CategoryName FROM Categories ORDER BY CategoryName');
  res.json(rows);
});

// ── Thêm danh mục mới ─────────────────────────────────────────
router.post('/categories', async (req, res) => {
  const { categoryName, description } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO Categories (CategoryName, Description) VALUES (?, ?)',
      [categoryName, description || null]
    );
    res.json({ message: 'Tạo danh mục thành công', categoryID: result.insertId, categoryName });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Thêm nhà cung cấp mới ─────────────────────────────────────
router.post('/suppliers', async (req, res) => {
  const { companyName, contactPhone, address } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO Suppliers (CompanyName, ContactPhone, Address) VALUES (?, ?, ?)',
      [companyName, contactPhone || null, address || null]
    );
    res.json({ message: 'Tạo nhà cung cấp thành công', supplierID: result.insertId, companyName });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Tồn kho theo từng lô riêng lẻ ────────────────────────────
router.get('/stock/batches', async (req, res) => {
  const [rows] = await db.query(
    `SELECT b.BatchID, p.Name AS ProductName, p.Unit,
            c.CategoryName, b.StockQuantity, b.ShelfQuantity,
            (b.StockQuantity + b.ShelfQuantity) AS TotalRemaining,
            b.ImportDate, b.ExpiryDate,
            DATEDIFF(b.ExpiryDate, CURDATE()) AS DaysUntilExpiry
     FROM   Batches b
     JOIN   Products p ON b.ProductID = p.ProductID
     JOIN   Categories c ON p.CategoryID = c.CategoryID
     WHERE  (b.StockQuantity + b.ShelfQuantity) > 0
     ORDER  BY p.Name, b.ExpiryDate ASC`
  );
  res.json(rows);
});

module.exports = router;
