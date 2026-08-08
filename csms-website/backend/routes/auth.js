const router = require('express').Router();
const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const [rows] = await db.query(
      'SELECT * FROM Users WHERE Username = ? AND IsActive = 1', [username]
    );
    if (!rows.length) return res.status(401).json({ message: 'Sai tên đăng nhập' });

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.PasswordHash);
    if (!valid) return res.status(401).json({ message: 'Sai mật khẩu' });

    const token = jwt.sign(
      { userID: user.UserID, role: user.Role, employeeID: user.EmployeeID, customerID: user.CustomerID },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );
    res.json({ token, role: user.Role, username: user.Username });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;