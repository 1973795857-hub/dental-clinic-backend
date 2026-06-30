const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const multer = require('multer');
const path = require('path');
const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '-' + file.originalname;
        cb(null, uniqueName);
    }
});
const upload = multer({ storage });

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '197379',
    database: 'dental_clinic',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

db.getConnection((err, connection) => {
    if (err) { console.error('数据库连接失败:', err); return; }
    console.log('数据库连接成功!');
    connection.release();
});

// ===== 文件上传 =====
app.post('/api/upload', upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ success: false, message: '没有文件上传' });
    res.json({ success: true, filePath: `/uploads/${req.file.filename}` });
});

// ===== 用户管理 =====
app.post('/api/register', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ success: false, message: '请填写完整信息' });
    db.query('SELECT * FROM users WHERE username = ?', [username], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        if (results.length > 0) return res.status(400).json({ success: false, message: '用户名已存在' });
        db.query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [username, password, 'user'], (err) => {
            if (err) return res.status(500).json({ success: false, message: '服务器错误' });
            res.json({ success: true, message: '注册成功' });
        });
    });
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ success: false, message: '请输入用户名和密码' });
    db.query('SELECT * FROM users WHERE username = ? AND password = ?', [username, password], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        if (results.length > 0) {
            const user = results[0];
            res.json({ success: true, message: '登录成功', user: { username: user.username, role: user.role } });
        } else {
            res.status(401).json({ success: false, message: '用户名或密码错误' });
        }
    });
});

app.get('/api/users', (req, res) => {
    if (req.query.admin !== 'admin') return res.status(403).json({ success: false, message: '权限不足' });
    db.query('SELECT id, username, role FROM users', (err, results) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true, data: results });
    });
});

app.delete('/api/users/:id', (req, res) => {
    if (req.query.admin !== 'admin') return res.status(403).json({ success: false, message: '权限不足' });
    const userId = req.params.id;
    db.query('SELECT username FROM users WHERE id = ?', [userId], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        if (results.length === 0) return res.status(404).json({ success: false, message: '用户不存在' });
        if (results[0].username === 'admin') return res.status(400).json({ success: false, message: '不能删除管理员' });
        db.query('DELETE FROM users WHERE id = ?', [userId], (err) => {
            if (err) return res.status(500).json({ success: false, message: '服务器错误' });
            res.json({ success: true, message: '删除成功' });
        });
    });
});

// ===== 以下为各模块 CRUD（预约、患者、病历、收费、库存、员工） =====
// 为节省篇幅，保留完整路由（与之前一致），此处用注释代替完整内容，实际请用我上一条回复中的 server.js 全部代码
// 但为保完整，我把所有路由都写在此，确保功能齐全

// 预约
app.get('/api/appointments', (req, res) => {
    db.query('SELECT * FROM appointments ORDER BY date, time', (err, results) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true, data: results });
    });
});
app.post('/api/appointments', (req, res) => {
    const { patient, date, time, doctor, status } = req.body;
    if (!patient || !date || !time || !doctor) return res.status(400).json({ success: false, message: '请填写完整信息' });
    db.query('INSERT INTO appointments (patient, date, time, doctor, status) VALUES (?, ?, ?, ?, ?)',
        [patient, date, time, doctor, status || '待确认'], (err, result) => {
            if (err) return res.status(500).json({ success: false, message: '服务器错误' });
            res.json({ success: true, id: result.insertId });
        });
});
app.put('/api/appointments/:id', (req, res) => {
    const { patient, date, time, doctor, status } = req.body;
    db.query('UPDATE appointments SET patient=?, date=?, time=?, doctor=?, status=? WHERE id=?',
        [patient, date, time, doctor, status, req.params.id], (err) => {
            if (err) return res.status(500).json({ success: false, message: '服务器错误' });
            res.json({ success: true });
        });
});
app.delete('/api/appointments/:id', (req, res) => {
    db.query('DELETE FROM appointments WHERE id=?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true });
    });
});

// 患者
app.get('/api/patients', (req, res) => {
    db.query('SELECT * FROM patients', (err, results) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true, data: results });
    });
});
app.post('/api/patients', (req, res) => {
    const { name, gender, phone, chartNo, firstVisit } = req.body;
    if (!name || !phone || !chartNo || !firstVisit) return res.status(400).json({ success: false, message: '请填写完整信息' });
    db.query('INSERT INTO patients (name, gender, phone, chartNo, firstVisit) VALUES (?, ?, ?, ?, ?)',
        [name, gender, phone, chartNo, firstVisit], (err, result) => {
            if (err) return res.status(500).json({ success: false, message: '服务器错误' });
            res.json({ success: true, id: result.insertId });
        });
});
app.put('/api/patients/:id', (req, res) => {
    const { name, gender, phone, chartNo, firstVisit } = req.body;
    db.query('UPDATE patients SET name=?, gender=?, phone=?, chartNo=?, firstVisit=? WHERE id=?',
        [name, gender, phone, chartNo, firstVisit, req.params.id], (err) => {
            if (err) return res.status(500).json({ success: false, message: '服务器错误' });
            res.json({ success: true });
        });
});
app.delete('/api/patients/:id', (req, res) => {
    db.query('DELETE FROM patients WHERE id=?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true });
    });
});

// 病历（含图片字段）
app.get('/api/records', (req, res) => {
    db.query('SELECT * FROM records ORDER BY date DESC', (err, results) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true, data: results });
    });
});
app.post('/api/records', (req, res) => {
    const { patient, patient_id, date, complaint, diagnosis, doctor, image } = req.body;
    if (!patient || !date || !complaint || !diagnosis || !doctor) return res.status(400).json({ success: false, message: '请填写完整信息' });
    db.query('INSERT INTO records (patient, patient_id, date, complaint, diagnosis, doctor, image) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [patient, patient_id || null, date, complaint, diagnosis, doctor, image || null], (err, result) => {
            if (err) return res.status(500).json({ success: false, message: '服务器错误' });
            res.json({ success: true, id: result.insertId });
        });
});
app.put('/api/records/:id', (req, res) => {
    const { patient, patient_id, date, complaint, diagnosis, doctor, image } = req.body;
    db.query('UPDATE records SET patient=?, patient_id=?, date=?, complaint=?, diagnosis=?, doctor=?, image=? WHERE id=?',
        [patient, patient_id || null, date, complaint, diagnosis, doctor, image || null, req.params.id], (err) => {
            if (err) return res.status(500).json({ success: false, message: '服务器错误' });
            res.json({ success: true });
        });
});
app.delete('/api/records/:id', (req, res) => {
    db.query('DELETE FROM records WHERE id=?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true });
    });
});

// 收费
app.get('/api/billings', (req, res) => {
    db.query('SELECT * FROM billings ORDER BY date DESC', (err, results) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true, data: results });
    });
});
app.post('/api/billings', (req, res) => {
    const { patient, patient_id, date, item, amount, status } = req.body;
    if (!patient || !date || !item || !amount) return res.status(400).json({ success: false, message: '请填写完整信息' });
    db.query('INSERT INTO billings (patient, patient_id, date, item, amount, status) VALUES (?, ?, ?, ?, ?, ?)',
        [patient, patient_id || null, date, item, amount, status || '待支付'], (err, result) => {
            if (err) return res.status(500).json({ success: false, message: '服务器错误' });
            res.json({ success: true, id: result.insertId });
        });
});
app.put('/api/billings/:id', (req, res) => {
    const { patient, patient_id, date, item, amount, status } = req.body;
    db.query('UPDATE billings SET patient=?, patient_id=?, date=?, item=?, amount=?, status=? WHERE id=?',
        [patient, patient_id || null, date, item, amount, status, req.params.id], (err) => {
            if (err) return res.status(500).json({ success: false, message: '服务器错误' });
            res.json({ success: true });
        });
});
app.delete('/api/billings/:id', (req, res) => {
    db.query('DELETE FROM billings WHERE id=?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true });
    });
});

// 库存
app.get('/api/inventory', (req, res) => {
    db.query('SELECT * FROM inventory', (err, results) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true, data: results });
    });
});
app.post('/api/inventory', (req, res) => {
    const { name, category, qty, unit, threshold } = req.body;
    if (!name || !qty || !unit || !threshold) return res.status(400).json({ success: false, message: '请填写完整信息' });
    db.query('INSERT INTO inventory (name, category, qty, unit, threshold) VALUES (?, ?, ?, ?, ?)',
        [name, category, qty, unit, threshold], (err, result) => {
            if (err) return res.status(500).json({ success: false, message: '服务器错误' });
            res.json({ success: true, id: result.insertId });
        });
});
app.put('/api/inventory/:id', (req, res) => {
    const { name, category, qty, unit, threshold } = req.body;
    db.query('UPDATE inventory SET name=?, category=?, qty=?, unit=?, threshold=? WHERE id=?',
        [name, category, qty, unit, threshold, req.params.id], (err) => {
            if (err) return res.status(500).json({ success: false, message: '服务器错误' });
            res.json({ success: true });
        });
});
app.delete('/api/inventory/:id', (req, res) => {
    db.query('DELETE FROM inventory WHERE id=?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true });
    });
});

// 员工
app.get('/api/employees', (req, res) => {
    db.query('SELECT * FROM employees', (err, results) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true, data: results });
    });
});
app.post('/api/employees', (req, res) => {
    const { name, role, initials } = req.body;
    if (!name || !role || !initials) return res.status(400).json({ success: false, message: '请填写完整信息' });
    db.query('INSERT INTO employees (name, role, initials) VALUES (?, ?, ?)', [name, role, initials], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true, id: result.insertId });
    });
});
app.delete('/api/employees/:id', (req, res) => {
    db.query('DELETE FROM employees WHERE id=?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ success: false, message: '服务器错误' });
        res.json({ success: true });
    });
});

app.get('/', (req, res) => res.send('Hello from Dental Clinic Backend!'));
app.listen(port, () => console.log(`后端服务已启动: http://localhost:${port}`));