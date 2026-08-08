const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');
const bcrypt = require('bcryptjs');

// Chỉ admin mới vào được
router.use(auth(['admin']));

// Danh sách nhân viên
router.get('/employees', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM Employees');
  res.json(rows);
});

// Thêm nhân viên + tạo tài khoản
router.post('/employees', async (req, res) => {
  const { fullName, shift, baseSalary, username, password } = req.body;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [emp] = await conn.query(
      'INSERT INTO Employees (FullName, Shift, BaseSalary) VALUES (?,?,?)',
      [fullName, shift, baseSalary]
    );
    const hash = await bcrypt.hash(password, 10);
    await conn.query(
      'INSERT INTO Users (EmployeeID, Username, PasswordHash, Role) VALUES (?,?,?,?)',
      [emp.insertId, username, hash, 'employee']
    );
    await conn.commit();
    res.json({ message: 'Tạo thành công' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: err.message });
  } finally { conn.release(); }
});

// Báo cáo doanh thu
router.get('/revenue', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM vw_DailyRevenue LIMIT 30');
  res.json(rows);
});

// Hàng sắp hết hạn
router.get('/expiring', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM vw_ExpiringBatches');
  res.json(rows);
});

// Tồn kho theo từng lô
router.get('/stock', async (req, res) => {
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

// Chốt lương tháng
router.post('/payroll/close', async (req, res) => {
  const { month, year } = req.body;
  await db.query('CALL CloseMonthlyPayroll(?, ?)', [month, year]);
  res.json({ message: `Đã chốt lương tháng ${month}/${year}` });
});

module.exports = router;

router.get('/customers', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM vw_CustomerLoyalty');
  res.json(rows);
});

// ── Lấy danh sách khuyến mãi ─────────────────────────────────
router.get('/promotions', async (req, res) => {
  const [rows] = await db.query(
    `SELECT p.*, COUNT(d.DiscountID) AS TotalProducts
     FROM Promotions p
     LEFT JOIN Discounts d ON p.PromotionID = d.PromotionID
     GROUP BY p.PromotionID
     ORDER BY p.StartDate DESC`
  );
  res.json(rows);
});

// ── Tạo chương trình KM mới ───────────────────────────────────
router.post('/promotions', async (req, res) => {
  const { promotionName, startDate, endDate, description } = req.body;
  try {
    const [r] = await db.query(
      'INSERT INTO Promotions (PromotionName, StartDate, EndDate, Description) VALUES (?,?,?,?)',
      [promotionName, startDate, endDate, description || null]
    );
    res.json({ message: 'Tạo KM thành công', promotionID: r.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Lấy chi tiết sản phẩm trong 1 KM ────────────────────────
router.get('/promotions/:id/discounts', async (req, res) => {
  const [rows] = await db.query(
    `SELECT d.*, p.Name AS ProductName, p.BasePrice
     FROM Discounts d
     JOIN Products p ON d.ProductID = p.ProductID
     WHERE d.PromotionID = ?`,
    [req.params.id]
  );
  res.json(rows);
});

// ── Thêm sản phẩm vào KM ─────────────────────────────────────
router.post('/promotions/:id/discounts', async (req, res) => {
  const { productID, discountPercent, maxDiscountAmount } = req.body;
  try {
    await db.query(
      'INSERT INTO Discounts (PromotionID, ProductID, DiscountPercent, MaxDiscountAmount) VALUES (?,?,?,?)',
      [req.params.id, productID, discountPercent, maxDiscountAmount || null]
    );
    res.json({ message: 'Đã thêm sản phẩm vào KM' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Xóa sản phẩm khỏi KM ─────────────────────────────────────
router.delete('/promotions/discounts/:discountID', async (req, res) => {
  await db.query('DELETE FROM Discounts WHERE DiscountID = ?', [req.params.discountID]);
  res.json({ message: 'Đã xóa' });
});

// ── Lấy danh sách sản phẩm (để thêm vào KM) ─────────────────
router.get('/products', async (req, res) => {
  const [rows] = await db.query(
    'SELECT ProductID, Name, BasePrice, Unit FROM Products ORDER BY Name'
  );
  res.json(rows);
});

// ── Lấy dữ liệu payroll tháng hiện tại ──────────────────────
router.get('/payroll/:month/:year', async (req, res) => {
  const [rows] = await db.query(
    `SELECT p.PayrollID, e.EmployeeID, e.FullName, e.Shift,
            e.BaseSalary, p.TotalShifts, p.Bonus, p.Deductions,
            p.NetSalary, p.PaymentDate
     FROM   Employees e
     LEFT JOIN Payrolls p ON e.EmployeeID = p.EmployeeID
       AND p.WorkMonth = ? AND p.WorkYear = ?
     ORDER  BY e.FullName`,
    [req.params.month, req.params.year]
  );
  res.json(rows);
});

// ── Cập nhật TotalShifts, Bonus, Deductions cho 1 nhân viên ──
router.put('/payroll', async (req, res) => {
  const { employeeID, month, year, totalShifts, bonus, deductions } = req.body;
  try {
    await db.query(
      `INSERT INTO Payrolls (EmployeeID, WorkMonth, WorkYear, TotalShifts, Bonus, Deductions, NetSalary)
       VALUES (?, ?, ?, ?, ?, ?, NULL)
       ON DUPLICATE KEY UPDATE
         TotalShifts = VALUES(TotalShifts),
         Bonus       = VALUES(Bonus),
         Deductions  = VALUES(Deductions),
         NetSalary   = NULL`,
      [employeeID, month, year, totalShifts||0, bonus||0, deductions||0]
    );
    res.json({ message: 'Đã cập nhật' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});