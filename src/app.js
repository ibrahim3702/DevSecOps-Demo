const express = require('express');
const _ = require('lodash');
const mysql = require('mysql'); // Intentional: using mysql module with insecure usage demo
const app = express();

app.use(express.json());

const PORT = process.env.PORT || 3000;

// Health endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

// Intentionally vulnerable: Command injection-like pattern via eval (DO NOT USE IN REAL APPS)
app.post('/unsafe-eval', (req, res) => {
    const { code } = req.body || {};
    if (typeof code !== 'string') {
        return res.status(400).json({ error: 'code must be a string' });
    }
    try {
        // Vulnerability: executing user-supplied code
        // Example payload: { "code": "1+1" }
        // More malicious payloads may access process.env etc.
        const result = eval(code); // Intentional vulnerability for SAST/DAST to catch
        res.json({ result });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Intentionally vulnerable: SQL injection via string concatenation
app.get('/user', (req, res) => {
    const id = req.query.id || '1';
    // No validation; direct concatenation
    const connection = mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASS || '',
        database: process.env.DB_NAME || 'demo'
    });

    connection.connect();

    const query = `SELECT * FROM users WHERE id = ${id}`; // vulnerable to SQL injection
    connection.query(query, (error, results) => {
        if (error) {
            res.status(500).json({ error: error.message });
        } else {
            res.json({ results });
        }
        connection.end();
    });
});

// Intentionally vulnerable: Prototype pollution via lodash < 4.17.19
app.post('/merge', (req, res) => {
    try {
        const target = {};
        // If body contains {"__proto__": {"polluted": true}}, lodash < 4.17.19 can pollute Object.prototype
        const merged = _.merge(target, req.body);
        res.json({ merged, polluted: {}.polluted === true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.listen(PORT, () => {
    console.log(`Demo app listening on port ${PORT}`);
});