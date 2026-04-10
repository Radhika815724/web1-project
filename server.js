const express = require('express');
const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const nodemailer = require('nodemailer');
const bcrypt = require('bcrypt');
const session = require('express-session');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const submissionsJsonPath = path.join(__dirname, 'submissions.json');
const dbPath = path.join(__dirname, 'submissions.db');

const gmailUser = process.env.GMAIL_USER;
const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;
const emailTo = process.env.EMAIL_TO;

let emailEnabled = false;
let transporter;

if (gmailUser && gmailAppPassword && emailTo) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: gmailUser,
      pass: gmailAppPassword,
    },
  });

  transporter.verify((err) => {
    if (err) {
      console.warn('Gmail transporter verification failed. Email notifications will not work:', err.message);
    } else {
      emailEnabled = true;
      console.log('Gmail transporter verified. Email notifications enabled.');
    }
  });
} else {
  console.warn('Gmail credentials not fully configured. Email notifications disabled.');
}

const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
  if (err) {
    console.error('Unable to open SQLite database:', err);
    process.exit(1);
  }

  // Create submissions table
  db.run(
    `CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,
    (createErr) => {
      if (createErr) {
        console.error('Unable to create submissions table:', createErr);
        process.exit(1);
      }
    }
  );

  // Create users table for authentication
  db.run(
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,
    (createErr) => {
      if (createErr) {
        console.error('Unable to create users table:', createErr);
        process.exit(1);
      }

      console.log('SQLite database initialized at', dbPath);
    }
  );
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // Set to true in production with HTTPS
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

function saveSubmissionToJson(submission) {
  return new Promise((resolve, reject) => {
    fs.readFile(submissionsJsonPath, 'utf8', (readErr, data) => {
      let submissions = [];

      if (!readErr && data) {
        try {
          submissions = JSON.parse(data);
        } catch (parseErr) {
          console.error('Failed to parse JSON file, overwriting with a new array:', parseErr);
        }
      }

      submissions.push(submission);

      fs.writeFile(submissionsJsonPath, JSON.stringify(submissions, null, 2), 'utf8', (writeErr) => {
        if (writeErr) {
          return reject(writeErr);
        }
        resolve();
      });
    });
  });
}

function saveSubmissionToSqlite(submission) {
  return new Promise((resolve, reject) => {
    db.run(
      'INSERT INTO submissions (name, email, message, created_at) VALUES (?, ?, ?, ?)',
      [submission.name, submission.email, submission.message, submission.createdAt],
      (err) => {
        if (err) {
          return reject(err);
        }
        resolve();
      }
    );
  });
}

app.post('/api/contact', async (req, res) => {
  const { name, email, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({ message: 'Please provide name, email, and message.' });
  }

  const submission = {
    id: Date.now(),
    name: name.trim(),
    email: email.trim(),
    message: message.trim(),
    createdAt: new Date().toISOString(),
  };

  try {
    await saveSubmissionToJson(submission);
    await saveSubmissionToSqlite(submission);

    if (emailEnabled && transporter) {
      const mailOptions = {
        from: gmailUser,
        to: emailTo,
        subject: `New contact form submission from ${submission.name}`,
        text: `Name: ${submission.name}\nEmail: ${submission.email}\n\n${submission.message}`,
        html: `<p><strong>Name:</strong> ${submission.name}</p><p><strong>Email:</strong> ${submission.email}</p><p><strong>Message:</strong></p><p>${submission.message.replace(/\n/g, '<br>')}</p>`,
      };

      await transporter.sendMail(mailOptions);
      console.log('Contact submission saved and email sent:', submission);
    } else {
      console.log('Contact submission saved (email notification skipped):', submission);
    }

    return res.json({ message: 'Message sent' });
  } catch (error) {
    console.error('Error handling contact submission:', error);
    return res.status(500).json({ message: 'Unable to send message at this time.' });
  }
});

// Middleware to check if user is authenticated
function requireAuth(req, res, next) {
  if (req.session.userId) {
    return next();
  }
  res.status(401).json({ message: 'Authentication required' });
}

// Signup API
app.post('/api/signup', async (req, res) => {
  const { name, email, password } = req.body;

  // Validation
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters long' });
  }

  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ message: 'Please provide a valid email address' });
  }

  try {
    // Check if user already exists
    const existingUser = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM users WHERE email = ?', [email], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (existingUser) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save user
    const result = await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO users (name, email, password, created_at) VALUES (?, ?, ?, ?)',
        [name.trim(), email.trim().toLowerCase(), hashedPassword, new Date().toISOString()],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });

    // Create session
    req.session.userId = result.id;
    req.session.userName = name.trim();

    res.json({ message: 'Account created successfully', user: { id: result.id, name: name.trim(), email: email.trim().toLowerCase() } });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Login API
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  // Validation
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    // Find user
    const user = await new Promise((resolve, reject) => {
      db.get('SELECT id, name, email, password FROM users WHERE email = ?', [email.trim().toLowerCase()], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Create session
    req.session.userId = user.id;
    req.session.userName = user.name;

    res.json({ message: 'Login successful', user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Logout API
app.post('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
      return res.status(500).json({ message: 'Logout failed' });
    }
    res.clearCookie('connect.sid');
    res.json({ message: 'Logout successful' });
  });
});

// Get current user API
app.get('/api/user', (req, res) => {
  if (req.session.userId) {
    res.json({
      id: req.session.userId,
      name: req.session.userName,
      email: req.session.email
    });
  } else {
    res.status(401).json({ message: 'Not authenticated' });
  }
});

// Check authentication status API
app.get('/api/check-auth', (req, res) => {
  if (req.session.userId) {
    res.json({ loggedIn: true, user: { id: req.session.userId, name: req.session.userName } });
  } else {
    res.json({ loggedIn: false });
  }
});

app.get('/api/submissions', (req, res) => {
  fs.readFile(submissionsJsonPath, 'utf8', (err, data) => {
    if (err) return res.json([]);
    try {
      const submissions = JSON.parse(data);
      res.json(submissions);
    } catch {
      res.json([]);
    }
  });
});

app.get('/submissions', (req, res) => {
  res.sendFile(path.join(__dirname, 'submissions.html'));
});

app.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, 'signup.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'login.html'));
});

app.get('/dashboard', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'dashboard.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

