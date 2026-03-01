const mysql = require("mysql2/promise");
require("dotenv").config();   // Load env variables

const centralDb = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_B_NAME,  
  waitForConnections: true,
  connectionLimit: 10
});

module.exports = centralDb;