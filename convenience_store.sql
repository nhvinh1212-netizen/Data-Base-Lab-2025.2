-- ============================================================
--  CONVENIENCE STORE MANAGEMENT SYSTEM (CSMS)
--  Nhóm 13 — HUST
--  MySQL
-- ============================================================

CREATE DATABASE IF NOT EXISTS ConvenienceStoreDB
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE ConvenienceStoreDB;


-- ============================================================
--  PHẦN 1: ĐỊNH NGHĨA BẢNG (DDL)
-- ============================================================

-- ------------------------------------------------------------
-- 1. Categories — Danh mục sản phẩm
-- ------------------------------------------------------------
CREATE TABLE Categories (
    CategoryID   INT          AUTO_INCREMENT PRIMARY KEY,
    CategoryName VARCHAR(100) NOT NULL,
    Description  TEXT
);

-- ------------------------------------------------------------
-- 2. Products — Sản phẩm
-- ------------------------------------------------------------
CREATE TABLE Products (
    ProductID  INT           AUTO_INCREMENT PRIMARY KEY,
    Name       VARCHAR(200)  NOT NULL,
    CategoryID INT,
    BasePrice  DECIMAL(15,2) NOT NULL,
    Unit       VARCHAR(50),
    FOREIGN KEY (CategoryID) REFERENCES Categories(CategoryID)
);

-- ------------------------------------------------------------
-- 3. Suppliers — Nhà cung cấp
-- ------------------------------------------------------------
CREATE TABLE Suppliers (
    SupplierID   INT          AUTO_INCREMENT PRIMARY KEY,
    CompanyName  VARCHAR(200) NOT NULL,
    ContactPhone VARCHAR(15),
    Address      TEXT
);

-- ------------------------------------------------------------
-- 4. Batches — Lô hàng & tồn kho
--    StockQuantity : số lượng trong kho
--    ShelfQuantity : số lượng trên kệ
-- ------------------------------------------------------------
CREATE TABLE Batches (
    BatchID       INT           AUTO_INCREMENT PRIMARY KEY,
    ProductID     INT           NOT NULL,
    SupplierID    INT,
    ImportDate    DATE          NOT NULL,
    ExpiryDate    DATE          NOT NULL,
    StockQuantity INT           DEFAULT 0,
    ShelfQuantity INT           DEFAULT 0,
    ImportPrice   DECIMAL(15,2) NOT NULL DEFAULT 0,
    FOREIGN KEY (ProductID)  REFERENCES Products(ProductID),
    FOREIGN KEY (SupplierID) REFERENCES Suppliers(SupplierID)
);

-- ------------------------------------------------------------
-- 5. Employees — Nhân viên
-- ------------------------------------------------------------
CREATE TABLE Employees (
    EmployeeID INT           AUTO_INCREMENT PRIMARY KEY,
    FullName   VARCHAR(100)  NOT NULL,
    Shift      VARCHAR(50),
    BaseSalary DECIMAL(15,2) NOT NULL
);

-- ------------------------------------------------------------
-- 6. Payrolls — Bảng lương
-- ------------------------------------------------------------
CREATE TABLE Payrolls (
    PayrollID   INT           AUTO_INCREMENT PRIMARY KEY,
    EmployeeID  INT           NOT NULL,
    WorkMonth   INT           NOT NULL CHECK (WorkMonth  BETWEEN 1 AND 12),
    WorkYear    INT           NOT NULL CHECK (WorkYear   > 2000),
    TotalShifts INT           DEFAULT 0,
    Bonus       DECIMAL(15,2) DEFAULT 0,
    Deductions  DECIMAL(15,2) DEFAULT 0,
    NetSalary   DECIMAL(15,2),
    PaymentDate DATE,
    UNIQUE KEY uq_payroll (EmployeeID, WorkMonth, WorkYear),
    FOREIGN KEY (EmployeeID) REFERENCES Employees(EmployeeID)
);

-- ------------------------------------------------------------
-- 7. Customers — Khách hàng thân thiết
--
--    LoyaltyPoints     : điểm hiện có (có thể dùng để thanh toán)
--    TotalPointsEarned : TỔNG điểm đã tích từ trước tới nay
--                        → dùng xếp hạng, KHÔNG giảm khi dùng điểm
--
--    Quy đổi tích:  1.000đ chi tiêu = 1 điểm
--    Quy đổi dùng:  1 điểm          = 100đ giảm giá
--
--    Hạng (theo TotalPointsEarned):
--      Bronze  :     0 – 499
--      Silver  :   500 – 1.999
--      Gold    : 2.000 – 4.999
--      Diamond : 5.000+
-- ------------------------------------------------------------
CREATE TABLE Customers (
    CustomerID        INT          AUTO_INCREMENT PRIMARY KEY,
    FullName          VARCHAR(100),
    Phone             VARCHAR(15)  UNIQUE,
    LoyaltyPoints     INT          DEFAULT 0,
    TotalPointsEarned INT          DEFAULT 0,
    MemberSince       DATE         DEFAULT (CURDATE())
);

-- ------------------------------------------------------------
-- 8. LoyaltySettings — Cấu hình tỉ lệ điểm (1 bản ghi duy nhất)
-- ------------------------------------------------------------
CREATE TABLE LoyaltySettings (
    SettingID            INT AUTO_INCREMENT PRIMARY KEY,
    PointsPerThousandVND INT NOT NULL DEFAULT 1,    -- 1.000đ → 1 điểm
    VNDPerPoint          INT NOT NULL DEFAULT 100,  -- 1 điểm → 100đ
    MinRedeemPoints      INT NOT NULL DEFAULT 10,   -- tối thiểu 10 điểm
    MaxRedeemPercent     INT NOT NULL DEFAULT 50    -- tối đa 50% hóa đơn
        CHECK (MaxRedeemPercent BETWEEN 1 AND 100)
);

INSERT INTO LoyaltySettings (PointsPerThousandVND, VNDPerPoint, MinRedeemPoints, MaxRedeemPercent)
VALUES (1, 100, 10, 50);

-- ------------------------------------------------------------
-- 9. Promotions — Chương trình khuyến mãi
-- ------------------------------------------------------------
CREATE TABLE Promotions (
    PromotionID   INT          AUTO_INCREMENT PRIMARY KEY,
    PromotionName VARCHAR(200) NOT NULL,
    StartDate     DATE         NOT NULL,
    EndDate       DATE         NOT NULL,
    Description   TEXT
);

-- ------------------------------------------------------------
-- 10. Discounts — Chi tiết giảm giá theo sản phẩm
-- ------------------------------------------------------------
CREATE TABLE Discounts (
    DiscountID        INT           AUTO_INCREMENT PRIMARY KEY,
    PromotionID       INT           NOT NULL,
    ProductID         INT           NOT NULL,
    DiscountPercent   INT           NOT NULL CHECK (DiscountPercent BETWEEN 1 AND 100),
    MaxDiscountAmount DECIMAL(15,2),                -- giới hạn số tiền giảm tối đa
    FOREIGN KEY (PromotionID) REFERENCES Promotions(PromotionID),
    FOREIGN KEY (ProductID)   REFERENCES Products(ProductID)
);

-- ------------------------------------------------------------
-- 11. Invoices — Hóa đơn (giao dịch POS)
-- ------------------------------------------------------------
CREATE TABLE Invoices (
    InvoiceID      INT           AUTO_INCREMENT PRIMARY KEY,
    CustomerID     INT,                              -- NULL = khách vãng lai
    EmployeeID     INT           NOT NULL,
    SubTotal       DECIMAL(15,2) DEFAULT 0,          -- tổng trước giảm giá
    TotalDiscount  DECIMAL(15,2) DEFAULT 0,          -- giảm từ khuyến mãi
    PointsRedeemed INT           DEFAULT 0,          -- số điểm dùng
    PointsDiscount DECIMAL(15,2) DEFAULT 0,          -- tiền giảm từ điểm
    FinalAmount    DECIMAL(15,2) DEFAULT 0,          -- thực thu
    PointsEarned   INT           DEFAULT 0,          -- điểm tích từ HĐ này
    InvoiceDate    DATETIME      DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (CustomerID) REFERENCES Customers(CustomerID),
    FOREIGN KEY (EmployeeID) REFERENCES Employees(EmployeeID)
);

-- ------------------------------------------------------------
-- 12. InvoiceDetails — Chi tiết hóa đơn
-- ------------------------------------------------------------
CREATE TABLE InvoiceDetails (
    InvoiceDetailID INT           AUTO_INCREMENT PRIMARY KEY,
    InvoiceID       INT           NOT NULL,
    BatchID         INT           NOT NULL,
    Quantity        INT           NOT NULL CHECK (Quantity > 0),
    UnitPrice       DECIMAL(15,2) NOT NULL,          -- giá tại thời điểm bán
    DiscountApplied DECIMAL(15,2) DEFAULT 0,         -- tiền giảm trên dòng này
    LineTotal       DECIMAL(15,2) NOT NULL,          -- thành tiền sau giảm
    FOREIGN KEY (InvoiceID) REFERENCES Invoices(InvoiceID),
    FOREIGN KEY (BatchID)   REFERENCES Batches(BatchID)
);

-- ------------------------------------------------------------
-- 13. LoyaltyTransactions — Lịch sử giao dịch điểm
-- ------------------------------------------------------------
CREATE TABLE LoyaltyTransactions (
    TransactionID   INT           AUTO_INCREMENT PRIMARY KEY,
    CustomerID      INT           NOT NULL,
    InvoiceID       INT,                             -- NULL = điều chỉnh thủ công
    TransactionType ENUM('earn','redeem','adjust')   NOT NULL,
    Points          INT           NOT NULL,          -- luôn dương
    BalanceAfter    INT           NOT NULL,
    Note            VARCHAR(255),
    CreatedAt       DATETIME      DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (CustomerID) REFERENCES Customers(CustomerID),
    FOREIGN KEY (InvoiceID)  REFERENCES Invoices(InvoiceID)
);

-- ------------------------------------------------------------
-- 14. Users — Tài khoản đăng nhập
-- ------------------------------------------------------------
CREATE TABLE Users (
    UserID       INT          AUTO_INCREMENT PRIMARY KEY,
    EmployeeID   INT          UNIQUE,
    CustomerID   INT          UNIQUE,  
    Username     VARCHAR(50)  NOT NULL UNIQUE,
    PasswordHash VARCHAR(255) NOT NULL,
    Role ENUM('admin','employee','customer') NOT NULL,
    IsActive     BOOLEAN      DEFAULT TRUE,
    FOREIGN KEY (EmployeeID) REFERENCES Employees(EmployeeID),
    FOREIGN KEY (CustomerID) REFERENCES Customers(CustomerID)
);


-- ============================================================
--  PHẦN 2: FUNCTION
-- ============================================================

-- ------------------------------------------------------------
-- F1. GetPromotionalPrice
--     Nhận ProductID + ngày → trả về giá sau khuyến mãi
--     (trả về BasePrice nếu không có KM)
-- ------------------------------------------------------------
DELIMITER $$

CREATE FUNCTION GetPromotionalPrice(
    p_ProductID INT,
    p_Date      DATE
)
RETURNS DECIMAL(15,2)
DETERMINISTIC
BEGIN
    DECLARE v_BasePrice      DECIMAL(15,2);
    DECLARE v_DiscountPct    INT           DEFAULT 0;
    DECLARE v_MaxDiscount    DECIMAL(15,2) DEFAULT NULL;
    DECLARE v_DiscountAmount DECIMAL(15,2);

    SELECT BasePrice INTO v_BasePrice
    FROM Products WHERE ProductID = p_ProductID;

    IF v_BasePrice IS NULL THEN
        RETURN NULL;
    END IF;

    -- Lấy mức giảm cao nhất đang áp dụng
    SELECT d.DiscountPercent, d.MaxDiscountAmount
    INTO   v_DiscountPct, v_MaxDiscount
    FROM   Discounts  d
    JOIN   Promotions p ON d.PromotionID = p.PromotionID
    WHERE  d.ProductID  = p_ProductID
      AND  p.StartDate <= p_Date
      AND  p.EndDate   >= p_Date
    ORDER  BY d.DiscountPercent DESC
    LIMIT  1;

    IF v_DiscountPct = 0 OR v_DiscountPct IS NULL THEN
        RETURN v_BasePrice;
    END IF;

    SET v_DiscountAmount = v_BasePrice * v_DiscountPct / 100;

    IF v_MaxDiscount IS NOT NULL AND v_DiscountAmount > v_MaxDiscount THEN
        SET v_DiscountAmount = v_MaxDiscount;
    END IF;

    RETURN v_BasePrice - v_DiscountAmount;
END$$

-- ------------------------------------------------------------
-- F2. CalculatePointsEarned
--     Tính điểm tích được từ số tiền thực trả
--     1.000đ → 1 điểm (FLOOR, không làm tròn lên)
-- ------------------------------------------------------------
CREATE FUNCTION CalculatePointsEarned(
    p_FinalAmount DECIMAL(15,2)
)
RETURNS INT
DETERMINISTIC
BEGIN
    DECLARE v_Rate INT DEFAULT 1;
    SELECT PointsPerThousandVND INTO v_Rate FROM LoyaltySettings LIMIT 1;
    RETURN FLOOR(p_FinalAmount / 1000) * v_Rate;
END$$

DELIMITER ;

/*  Kiểm tra nhanh:
    SELECT GetPromotionalPrice(1, CURDATE());
    SELECT CalculatePointsEarned(75500);   -- → 75
    SELECT CalculatePointsEarned(999);     -- → 0
*/


-- ============================================================
--  PHẦN 3: TRIGGER
-- ============================================================

-- ------------------------------------------------------------
-- T1. trg_SaleDeductShelf
--     BEFORE INSERT trên InvoiceDetails
--     → Kiểm tra & trừ ShelfQuantity khi bán hàng
-- ------------------------------------------------------------
DELIMITER $$

CREATE TRIGGER trg_SaleDeductShelf
BEFORE INSERT ON InvoiceDetails
FOR EACH ROW
BEGIN
    DECLARE v_Shelf INT;

    SELECT ShelfQuantity INTO v_Shelf
    FROM   Batches WHERE BatchID = NEW.BatchID;

    IF v_Shelf IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lô hàng không tồn tại';
    END IF;

    IF v_Shelf < NEW.Quantity THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Hàng trên kệ không đủ số lượng';
    END IF;

    UPDATE Batches
    SET    ShelfQuantity = ShelfQuantity - NEW.Quantity
    WHERE  BatchID = NEW.BatchID;
END$$

-- ------------------------------------------------------------
-- T2. trg_EarnPointsAfterInvoice
--     AFTER UPDATE trên Invoices
--     → Khi FinalAmount được ghi (> 0) thì tích điểm cho khách
--     Trigger này kích hoạt sau khi FinalizeInvoice UPDATE xong
-- ------------------------------------------------------------
CREATE TRIGGER trg_EarnPointsAfterInvoice
AFTER UPDATE ON Invoices
FOR EACH ROW
BEGIN
    DECLARE v_NewBalance INT;

    -- Chỉ xử lý khi FinalAmount vừa được cập nhật từ 0 lên > 0
    -- và hóa đơn thuộc về khách hàng có tài khoản
    IF NEW.CustomerID IS NOT NULL
       AND NEW.PointsEarned > 0
       AND OLD.PointsEarned = 0
    THEN
        -- Cộng điểm vào tài khoản
        UPDATE Customers
        SET    LoyaltyPoints     = LoyaltyPoints     - NEW.PointsRedeemed + NEW.PointsEarned,
               TotalPointsEarned = TotalPointsEarned + NEW.PointsEarned
        WHERE  CustomerID = NEW.CustomerID;

        SELECT LoyaltyPoints INTO v_NewBalance
        FROM   Customers WHERE CustomerID = NEW.CustomerID;

        -- Ghi lịch sử trừ điểm (nếu có)
        IF NEW.PointsRedeemed > 0 THEN
            INSERT INTO LoyaltyTransactions
                (CustomerID, InvoiceID, TransactionType, Points, BalanceAfter, Note)
            VALUES (
                NEW.CustomerID, NEW.InvoiceID, 'redeem',
                NEW.PointsRedeemed,
                v_NewBalance + NEW.PointsEarned,
                CONCAT('Dùng ', NEW.PointsRedeemed, ' điểm (= ',
                       FORMAT(NEW.PointsDiscount, 0), 'đ) — HĐ #', NEW.InvoiceID)
            );
        END IF;

        -- Ghi lịch sử cộng điểm
        INSERT INTO LoyaltyTransactions
            (CustomerID, InvoiceID, TransactionType, Points, BalanceAfter, Note)
        VALUES (
            NEW.CustomerID, NEW.InvoiceID, 'earn',
            NEW.PointsEarned, v_NewBalance,
            CONCAT('Tích ', NEW.PointsEarned, ' điểm từ ',
                   FORMAT(NEW.FinalAmount, 0), 'đ — HĐ #', NEW.InvoiceID)
        );
    END IF;
END$$

DELIMITER ;


-- ============================================================
--  PHẦN 4: STORED PROCEDURE
-- ============================================================

-- ------------------------------------------------------------
-- P1. RestockShelf — Châm hàng từ kho ra kệ
-- ------------------------------------------------------------
DELIMITER $$

CREATE PROCEDURE RestockShelf(
    IN p_BatchID  INT,
    IN p_Quantity INT
)
BEGIN
    DECLARE v_Stock INT;

    SELECT StockQuantity INTO v_Stock
    FROM   Batches WHERE BatchID = p_BatchID;

    IF v_Stock IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lô hàng không tồn tại';
    ELSEIF p_Quantity <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Số lượng phải lớn hơn 0';
    ELSEIF v_Stock < p_Quantity THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Số lượng trong kho không đủ';
    ELSE
        UPDATE Batches
        SET    StockQuantity = StockQuantity - p_Quantity,
               ShelfQuantity = ShelfQuantity + p_Quantity
        WHERE  BatchID = p_BatchID;

        SELECT CONCAT('Đã châm ', p_Quantity, ' sản phẩm lên kệ từ lô #', p_BatchID) AS Result;
    END IF;
END$$

-- ------------------------------------------------------------
-- P2. CreateInvoice
--     Bước 1 của luồng POS: tạo hóa đơn, kiểm tra điểm đầu vào
--     Sau khi gọi P2, web app INSERT từng InvoiceDetails,
--     rồi gọi P3 FinalizeInvoice để chốt.
-- ------------------------------------------------------------
CREATE PROCEDURE CreateInvoice(
    IN  p_CustomerID     INT,       -- NULL = khách vãng lai
    IN  p_EmployeeID     INT,
    IN  p_PointsToRedeem INT,       -- 0 = không dùng điểm
    OUT p_InvoiceID      INT
)
BEGIN
    DECLARE v_LoyaltyPoints INT DEFAULT 0;
    DECLARE v_MinRedeem     INT;

    SELECT MinRedeemPoints INTO v_MinRedeem FROM LoyaltySettings LIMIT 1;

    IF p_PointsToRedeem > 0 THEN
        IF p_CustomerID IS NULL THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Khách vãng lai không thể dùng điểm tích lũy';
        END IF;

        SELECT LoyaltyPoints INTO v_LoyaltyPoints
        FROM   Customers WHERE CustomerID = p_CustomerID;

        IF v_LoyaltyPoints < p_PointsToRedeem THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Số điểm tích lũy không đủ';
        END IF;

        IF p_PointsToRedeem < v_MinRedeem THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Chưa đạt số điểm tối thiểu để sử dụng (tối thiểu 10 điểm)';
        END IF;
    END IF;

    INSERT INTO Invoices (CustomerID, EmployeeID, PointsRedeemed)
    VALUES (p_CustomerID, p_EmployeeID, p_PointsToRedeem);

    SET p_InvoiceID = LAST_INSERT_ID();
END$$

-- ------------------------------------------------------------
-- P3. FinalizeInvoice
--     Bước 2 của luồng POS: tính tổng tiền, áp dụng điểm,
--     cập nhật hóa đơn → trigger T2 tự động xử lý điểm
-- ------------------------------------------------------------
CREATE PROCEDURE FinalizeInvoice(
    IN p_InvoiceID INT
)
BEGIN
    DECLARE v_CustomerID     INT;
    DECLARE v_SubTotal       DECIMAL(15,2);
    DECLARE v_TotalDiscount  DECIMAL(15,2);
    DECLARE v_PointsRedeemed INT;
    DECLARE v_PointsDiscount DECIMAL(15,2);
    DECLARE v_FinalAmount    DECIMAL(15,2);
    DECLARE v_PointsEarned   INT;
    DECLARE v_MaxRedeemPct   INT;
    DECLARE v_VNDPerPoint    INT;
    DECLARE v_MaxRedeemVND   DECIMAL(15,2);

    SELECT MaxRedeemPercent, VNDPerPoint
    INTO   v_MaxRedeemPct, v_VNDPerPoint
    FROM   LoyaltySettings LIMIT 1;

    -- Tổng hợp từ InvoiceDetails
    SELECT IFNULL(SUM(Quantity * UnitPrice), 0),
           IFNULL(SUM(DiscountApplied), 0)
    INTO   v_SubTotal, v_TotalDiscount
    FROM   InvoiceDetails
    WHERE  InvoiceID = p_InvoiceID;

    SELECT CustomerID, PointsRedeemed
    INTO   v_CustomerID, v_PointsRedeemed
    FROM   Invoices WHERE InvoiceID = p_InvoiceID;

    -- Giới hạn điểm tối đa được dùng (50% giá trị sau KM)
    SET v_MaxRedeemVND   = (v_SubTotal - v_TotalDiscount) * v_MaxRedeemPct / 100;
    SET v_PointsDiscount =  v_PointsRedeemed * v_VNDPerPoint;   -- 1 điểm = 100đ

    IF v_PointsDiscount > v_MaxRedeemVND THEN
        SET v_PointsDiscount = FLOOR(v_MaxRedeemVND / 100) * 100;   -- làm tròn xuống 100đ
        SET v_PointsRedeemed = v_PointsDiscount / v_VNDPerPoint;
    END IF;

    SET v_FinalAmount = v_SubTotal - v_TotalDiscount - v_PointsDiscount;
    IF v_FinalAmount < 0 THEN SET v_FinalAmount = 0; END IF;

    -- Tích điểm chỉ tính trên tiền thực trả (không tính phần bù bằng điểm)
    SET v_PointsEarned = CalculatePointsEarned(v_FinalAmount);

    -- Cập nhật hóa đơn → trigger T2 sẽ tự động xử lý điểm khách hàng
    UPDATE Invoices
    SET SubTotal       = v_SubTotal,
        TotalDiscount  = v_TotalDiscount,
        PointsRedeemed = v_PointsRedeemed,
        PointsDiscount = v_PointsDiscount,
        FinalAmount    = v_FinalAmount,
        PointsEarned   = v_PointsEarned
    WHERE InvoiceID = p_InvoiceID;

    -- Trả kết quả về web app
    SELECT
        v_SubTotal                                          AS SubTotal,
        v_TotalDiscount                                     AS PromoDiscount,
        v_PointsRedeemed                                    AS PointsRedeemed,
        v_PointsDiscount                                    AS PointsDiscount,
        v_FinalAmount                                       AS FinalAmount,
        v_PointsEarned                                      AS PointsEarned,
        (SELECT LoyaltyPoints
         FROM   Customers WHERE CustomerID = v_CustomerID)  AS NewPointBalance;
END$$
select * from payrolls;
-- ------------------------------------------------------------
-- P4. AdjustLoyaltyPoints — Điều chỉnh điểm thủ công (admin)
-- ------------------------------------------------------------
CREATE PROCEDURE AdjustLoyaltyPoints(
    IN p_CustomerID INT,
    IN p_Points     INT,         -- dương = cộng thêm, âm = trừ bớt
    IN p_Note       VARCHAR(255)
)
BEGIN
    DECLARE v_Current INT;
    DECLARE v_New     INT;

    SELECT LoyaltyPoints INTO v_Current
    FROM   Customers WHERE CustomerID = p_CustomerID;

    IF v_Current IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Khách hàng không tồn tại';
    END IF;

    SET v_New = v_Current + p_Points;

    IF v_New < 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Số điểm sau điều chỉnh không được âm';
    END IF;

    UPDATE Customers
    SET    LoyaltyPoints     = v_New,
           TotalPointsEarned = IF(p_Points > 0, TotalPointsEarned + p_Points, TotalPointsEarned)
    WHERE  CustomerID = p_CustomerID;

    INSERT INTO LoyaltyTransactions
        (CustomerID, InvoiceID, TransactionType, Points, BalanceAfter, Note)
    VALUES
        (p_CustomerID, NULL, 'adjust', ABS(p_Points), v_New, p_Note);
END$$

-- ------------------------------------------------------------
-- P5. CloseMonthlyPayroll — Chốt lương tháng
-- ------------------------------------------------------------
CREATE PROCEDURE CloseMonthlyPayroll(
    IN p_Month INT,
    IN p_Year  INT
)
BEGIN
    DECLARE v_EmployeeID  INT;
    DECLARE v_BaseSalary  DECIMAL(15,2);
    DECLARE v_TotalShifts INT           DEFAULT 0;
    DECLARE v_Bonus       DECIMAL(15,2) DEFAULT 0;
    DECLARE v_Deductions  DECIMAL(15,2) DEFAULT 0;
    DECLARE v_NetSalary   DECIMAL(15,2);
    DECLARE done          INT           DEFAULT FALSE;

    DECLARE cur CURSOR FOR
        SELECT EmployeeID, BaseSalary FROM Employees;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

    OPEN cur;
    loop_emp: LOOP
        FETCH cur INTO v_EmployeeID, v_BaseSalary;
        IF done THEN LEAVE loop_emp; END IF;

        SET v_TotalShifts = 0;
        SET v_Bonus       = 0;
        SET v_Deductions  = 0;

        -- Lấy dữ liệu chấm công / thưởng / phạt nếu đã nhập sẵn
        SELECT TotalShifts, Bonus, Deductions
        INTO   v_TotalShifts, v_Bonus, v_Deductions
        FROM   Payrolls
        WHERE  EmployeeID = v_EmployeeID
          AND  WorkMonth  = p_Month
          AND  WorkYear   = p_Year
        LIMIT  1;

        SET v_NetSalary = (v_TotalShifts * v_BaseSalary) + v_Bonus - v_Deductions;

        INSERT INTO Payrolls
            (EmployeeID, WorkMonth, WorkYear, TotalShifts, Bonus, Deductions, NetSalary, PaymentDate)
        VALUES
            (v_EmployeeID, p_Month, p_Year, v_TotalShifts, v_Bonus, v_Deductions, v_NetSalary, CURDATE())
        ON DUPLICATE KEY UPDATE
            NetSalary   = v_NetSalary,
            PaymentDate = CURDATE();
    END LOOP;
    CLOSE cur;

    SELECT CONCAT('Đã chốt lương tháng ', p_Month, '/', p_Year) AS Result;
END$$

SELECT * FROM payrolls

DELIMITER ;


-- ============================================================
--  PHẦN 5: VIEW
-- ============================================================

-- ------------------------------------------------------------
-- V1. vw_ExpiringBatches — Lô hàng sắp hết hạn trong 30 ngày
-- ------------------------------------------------------------
CREATE VIEW vw_ExpiringBatches AS
SELECT
    b.BatchID,
    p.Name                                              AS ProductName,
    p.Unit,
    b.ImportDate,
    b.ExpiryDate,
    DATEDIFF(b.ExpiryDate, CURDATE())                   AS DaysUntilExpiry,
    b.StockQuantity,
    b.ShelfQuantity,
    (b.StockQuantity + b.ShelfQuantity)                 AS TotalRemaining
FROM   Batches  b
JOIN   Products p ON b.ProductID = p.ProductID
WHERE  b.ExpiryDate BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
  AND  (b.StockQuantity + b.ShelfQuantity) > 0
ORDER  BY b.ExpiryDate ASC;

-- ------------------------------------------------------------
-- V2. vw_CustomerLoyalty — Điểm & hạng thành viên
--
--    Hạng dựa trên TotalPointsEarned (không giảm khi dùng điểm):
--      Bronze  :     0 – 499
--      Silver  :   500 – 1.999
--      Gold    : 2.000 – 4.999
--      Diamond : 5.000+
-- ------------------------------------------------------------
CREATE VIEW vw_CustomerLoyalty AS
SELECT
    c.CustomerID,
    c.FullName,
    c.Phone,
    c.LoyaltyPoints                                     AS CurrentPoints,
    c.TotalPointsEarned,
    CASE
        WHEN c.TotalPointsEarned >= 5000 THEN 'Diamond'
        WHEN c.TotalPointsEarned >= 2000 THEN 'Gold'
        WHEN c.TotalPointsEarned >=  500 THEN 'Silver'
        ELSE                                   'Bronze'
    END                                                 AS MemberTier,
    CASE
        WHEN c.TotalPointsEarned >= 5000 THEN 0
        WHEN c.TotalPointsEarned >= 2000 THEN 5000 - c.TotalPointsEarned
        WHEN c.TotalPointsEarned >=  500 THEN 2000 - c.TotalPointsEarned
        ELSE                                   500  - c.TotalPointsEarned
    END                                                 AS PointsToNextTier,
    (c.LoyaltyPoints * s.VNDPerPoint)                   AS RedeemableValueVND,
    c.MemberSince
FROM   Customers      c
CROSS  JOIN LoyaltySettings s;

-- ------------------------------------------------------------
-- V3. vw_LoyaltyHistory — Lịch sử giao dịch điểm
-- ------------------------------------------------------------
CREATE VIEW vw_LoyaltyHistory AS
SELECT
    lt.TransactionID,
    c.FullName                                          AS CustomerName,
    c.Phone,
    lt.TransactionType,
    lt.Points,
    lt.BalanceAfter,
    lt.Note,
    lt.InvoiceID,
    lt.CreatedAt
FROM   LoyaltyTransactions lt
JOIN   Customers           c  ON lt.CustomerID = c.CustomerID
ORDER  BY lt.CreatedAt DESC;

-- ------------------------------------------------------------
-- V4. vw_DailyRevenue — Doanh thu theo ngày (báo cáo)
-- ------------------------------------------------------------
CREATE VIEW vw_DailyRevenue AS
SELECT
    DATE(InvoiceDate)           AS SaleDate,
    COUNT(*)                    AS TotalInvoices,
    SUM(SubTotal)               AS GrossRevenue,
    SUM(TotalDiscount)          AS TotalPromoDiscount,
    SUM(PointsDiscount)         AS TotalPointsDiscount,
    SUM(FinalAmount)            AS NetRevenue,
    SUM(PointsEarned)           AS TotalPointsIssued
FROM  Invoices
GROUP BY DATE(InvoiceDate)
ORDER BY SaleDate DESC;

-- ------------------------------------------------------------
-- V5. vw_StockSummary — Tổng quan tồn kho theo sản phẩm
-- ------------------------------------------------------------
CREATE VIEW vw_StockSummary AS
SELECT
    p.ProductID,
    p.Name                              AS ProductName,
    p.Unit,
    c.CategoryName,
    SUM(b.StockQuantity)                AS TotalInStock,
    SUM(b.ShelfQuantity)                AS TotalOnShelf,
    SUM(b.StockQuantity + b.ShelfQuantity) AS TotalRemaining,
    MIN(b.ExpiryDate)                   AS NearestExpiry
FROM   Products    p
JOIN   Categories  c ON p.CategoryID  = c.CategoryID
LEFT   JOIN Batches b ON p.ProductID  = b.ProductID
GROUP  BY p.ProductID, p.Name, p.Unit, c.CategoryName;

USE ConvenienceStoreDB;

-- ── Danh mục & sản phẩm mẫu ──────────────────────────────────
INSERT INTO Categories (CategoryName) VALUES ('Đồ uống'), ('Bánh kẹo'), ('Mì ăn liền');

INSERT INTO Products (Name, CategoryID, BasePrice, Unit) VALUES
('Nước suối Lavie 500ml', 1, 6000, 'chai'),
('Trà xanh 0 độ 455ml',  1, 10000, 'chai'),
('Bánh Oreo',            2, 15000, 'gói'),
('Mì Hảo Hảo tôm chua', 3, 5000,  'gói');

-- ── Nhà cung cấp ─────────────────────────────────────────────
INSERT INTO Suppliers (CompanyName, ContactPhone) VALUES
('Công ty Thực phẩm ABC', '0901234567');

-- ── Lô hàng (có cả tồn kho lẫn trên kệ) ─────────────────────
INSERT INTO Batches (ProductID, SupplierID, ImportDate, ExpiryDate, StockQuantity, ShelfQuantity, ImportPrice) VALUES
(1, 1, '2025-06-01', '2026-12-01', 100, 20, 4000),
(2, 1, '2025-06-01', '2026-10-01', 50,  10, 7000),
(3, 1, '2025-06-01', '2026-08-01', 30,   5, 10000),
(4, 1, '2025-06-01', '2026-09-01', 80,  15, 3500);

-- ── Nhân viên ────────────────────────────────────────────────
INSERT INTO Employees (FullName, Shift, BaseSalary) VALUES
('Admin Hệ thống', 'N/A',    0),
('Nguyễn Văn An',  'Sáng',   150000),
('Trần Thị Bình',  'Chiều',  150000);

-- ── Tài khoản đăng nhập ──────────────────────────────────────
-- Password "admin123"   → bcrypt hash
-- Password "emp123"     → bcrypt hash
INSERT INTO Users (EmployeeID, CustomerID, Username, PasswordHash, Role) VALUES
(1, NULL, 'admin',
 '$2b$10$boWhJhLQv/1pDN7N09/FY.JV6w3JRVsNNAIu04RMRjYPQiwrkkSOK',
 'admin'),
(2, NULL, 'nvan_an',
 '$2b$10$M9PG1gKXBcWMZpCV31VIu.qsFM7ys9WWnL3gySTDJr9dfvPx9DkQO',
 'employee'),
(3, NULL, 'tbinh',
 '$2b$10$M9PG1gKXBcWMZpCV31VIu.qsFM7ys9WWnL3gySTDJr9dfvPx9DkQO',
 'employee');

-- ── Khách hàng + tài khoản customer ──────────────────────────
INSERT INTO Customers (FullName, Phone, LoyaltyPoints, TotalPointsEarned, MemberSince) VALUES
('Lê Minh Tuấn', '0912345678', 350, 350,  '2024-01-15'),
('Phạm Thị Lan',  '0987654321', 1200, 1800, '2023-06-01');

-- Tài khoản cho 2 khách (password "cus123")
INSERT INTO Users (EmployeeID, CustomerID, Username, PasswordHash, Role) VALUES
(NULL, 1, 'letuan',
 '$2b$10$36A7Ww0pLEe.Ar1DMMczhOT6CI7fNZIHJDxenR.lvLYPAQVqtOw.6',
 'customer'),
(NULL, 2, 'pthilan',
 '$2b$10$36A7Ww0pLEe.Ar1DMMczhOT6CI7fNZIHJDxenR.lvLYPAQVqtOw.6',
 'customer');
 
 -- vttrinh 0912345699
 
-- 1. Tắt chế độ Safe Update
SET SQL_SAFE_UPDATES = 0;

-- 2. Chạy câu lệnh UPDATE của bạn
UPDATE Users SET PasswordHash = '$2b$10$QEPsXg2SobFjCKX9FT/Vjuk9nCDoDvgvVabksfTkFLUilpRu/Ck.i' WHERE Role = 'employee';

-- 3. Bật lại chế độ Safe Update để bảo vệ dữ liệu sau này
SET SQL_SAFE_UPDATES = 1;

 
