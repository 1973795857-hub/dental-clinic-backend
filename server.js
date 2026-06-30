const express = require('express');
const cors = require('cors');
const Datastore = require('nedb');
const multer = require('multer');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

// ===== 中间件 =====
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// ===== 文件上传 =====
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '-' + file.originalname;
        cb(null, uniqueName);
    }
});
const upload = multer({ storage });

// ===== 数据库（NeDB）=====
const users = new Datastore({ filename: 'db/users.db', autoload: true });
const appointments = new Datastore({ filename: 'db/appointments.db', autoload: true });
const patients = new Datastore({ filename: 'db/patients.db', autoload: true });
const records = new Datastore({ filename: 'db/records.db', autoload: true });
const billings = new Datastore({ filename: 'db/billings.db', autoload: true });
const inventory = new Datastore({ filename: 'db/inventory.db', autoload: true });
const employees = new Datastore({ filename: 'db/employees.db', autoload: true });

// ===== 文件上传 =====
app.post('/api/upload', upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ success: false, message: '没有文件上传' });
    res.json({ success: true, filePath: `/uploads/${req.file.filename}` });
});

// ===== 用户 =====
app.post('/api/register', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ success: false, message: '请填写完整信息' });

    users.findOne({ username }, (err, doc) => {
        if (doc) return res.status(400).json({ success: false, message: '用户名已存在' });

        users.insert({ username, password, role: 'user' }, () => {
            res.json({ success: true, message: '注册成功' });
        });
    });
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    users.findOne({ username, password }, (err, user) => {
        if (!user) return res.status(401).json({ success: false, message: '用户名或密码错误' });

        res.json({
            success: true,
            message: '登录成功',
            user: { username: user.username, role: user.role }
        });
    });
});

// ===== 预约 =====
app.get('/api/appointments', (req, res) => {
    appointments.find({}).sort({ date: 1, time: 1 }).exec((err, docs) => {
        res.json({ success: true, data: docs });
    });
});

app.post('/api/appointments', (req, res) => {
    appointments.insert(req.body, (err, doc) => {
        res.json({ success: true, id: doc._id });
    });
});

app.delete('/api/appointments/:id', (req, res) => {
    appointments.remove({ _id: req.params.id }, {}, () => {
        res.json({ success: true });
    });
});

// ===== 患者 =====
app.get('/api/patients', (req, res) => {
    patients.find({}, (err, docs) => {
        res.json({ success: true, data: docs });
    });
});

app.post('/api/patients', (req, res) => {
    patients.insert(req.body, (err, doc) => {
        res.json({ success: true, id: doc._id });
    });
});

// ===== 病历 =====
app.get('/api/records', (req, res) => {
    records.find({}).sort({ date: -1 }).exec((err, docs) => {
        res.json({ success: true, data: docs });
    });
});

app.post('/api/records', (req, res) => {
    records.insert(req.body, (err, doc) => {
        res.json({ success: true, id: doc._id });
    });
});

// ===== 收费 =====
app.get('/api/billings', (req, res) => {
    billings.find({}).sort({ date: -1 }).exec((err, docs) => {
        res.json({ success: true, data: docs });
    });
});

app.post('/api/billings', (req, res) => {
    billings.insert(req.body, (err, doc) => {
        res.json({ success: true, id: doc._id });
    });
});

// ===== 库存 =====
app.get('/api/inventory', (req, res) => {
    inventory.find({}, (err, docs) => {
        res.json({ success: true, data: docs });
    });
});

app.post('/api/inventory', (req, res) => {
    inventory.insert(req.body, (err, doc) => {
        res.json({ success: true, id: doc._id });
    });
});

// ===== 员工 =====
app.get('/api/employees', (req, res) => {
    employees.find({}, (err, docs) => {
        res.json({ success: true, data: docs });
    });
});

app.post('/api/employees', (req, res) => {
    employees.insert(req.body, (err, doc) => {
        res.json({ success: true, id: doc._id });
    });
});

// ===== 首页 =====
app.get('/', (req, res) => {
    res.send('Dental Clinic Backend Running (NeDB)');
});

// ===== 启动 =====
app.listen(port, () => {
    console.log(`后端已启动: http://localhost:${port}`);
});
module.exports = app;