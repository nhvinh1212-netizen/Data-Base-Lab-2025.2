const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

router.use(auth(['customer']));

router.get('/profile', async (req, res) => {
  const [rows] = await db.query(
    'SELECT * FROM vw_CustomerLoyalty WHERE CustomerID = ?',
    [req.user.customerID]
  );
  res.json(rows[0]);
});

router.get('/history', async (req, res) => {
  const [rows] = await db.query(
    'SELECT * FROM vw_LoyaltyHistory WHERE Phone = (SELECT Phone FROM Customers WHERE CustomerID = ?)',
    [req.user.customerID]
  );
  res.json(rows);
});

module.exports = router;