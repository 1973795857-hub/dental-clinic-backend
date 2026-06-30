// 读取根目录.env里的数据库地址
require('dotenv').config()
// 引入pg数据库模块
const { Pool } = require('pg')

// 创建数据库连接池
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
})

// 导出连接池，所有接口文件都能调用
module.exports = pool