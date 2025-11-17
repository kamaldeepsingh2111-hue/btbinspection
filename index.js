import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import { sendEmail, formatInspectionEmail } from './emailService.js';
import { db } from './server/db.js';
import { inspections, locations, users } from './shared/schema.js';
import { eq, desc, and, gte, lte, sql } from 'drizzle-orm';
const app = express();
const PORT = process.env.PORT || 5000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const DATA_FILE = path.join(__dirname, 'inspections.json');

// Admin passcode - set via environment variable or default
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'btb2024';

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify([]));
}

// Parse JSON up to ~5MB and handle form uploads
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(cookieParser());

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // Set to true if using HTTPS
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Serve static files
app.use(express.static('public'));

// Authentication middleware
function requireAuth(req, res, next) {
  if (req.session && req.session.authenticated) {
    return next();
  }
  return res.redirect('/login');
}

// Explicit root route
app.get('/', (_req, res) => {
  res.sendFile(path.join(process.cwd(), 'public', 'index.html'));
});

// Login page
app.get('/login', (req, res) => {
  if (req.session && req.session.authenticated) {
    return res.redirect('/dashboard');
  }
  res.sendFile(path.join(process.cwd(), 'public', 'login.html'));
});

// Login endpoint
app.post('/api/auth/login', (req, res) => {
  const { passcode } = req.body;
  
  if (passcode === ADMIN_PASSCODE) {
    req.session.authenticated = true;
    return res.json({ ok: true });
  }
  
  return res.status(401).json({ ok: false, error: 'Invalid passcode' });
});

// Logout endpoint
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ ok: false, error: 'Logout failed' });
    }
    res.clearCookie('connect.sid');
    return res.json({ ok: true });
  });
});

// Dashboard route - protected
app.get('/dashboard', requireAuth, (_req, res) => {
  res.sendFile(path.join(process.cwd(), 'public', 'dashboard.html'));
});

// Health routes
app.get('/health', (_req, res) => res.json({ ok: true }));
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Submit inspection - saves to database and optionally sends email
app.post('/api/submit', async (req, res) => {
  try {
    const { meta, answers } = req.body;
    
    // Save to database
    const [savedInspection] = await db.insert(inspections).values({
      inspectionDate: meta.Date,
      location: meta.Location,
      inspector: meta.Inspector,
      email: meta.Email,
      scoreEnvironment: meta.Score_Environment || 0,
      scoreProduct: meta.Score_Product || 0,
      scoreService: meta.Score_Service || 0,
      scoreOverall: meta.Score_Overall || 0,
      answers: answers,
    }).returning();

    // Save to local file as backup
    try {
      const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      data.push({ ...meta, answers, id: savedInspection.id });
      fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    } catch (fileErr) {
      console.warn('Could not save to local file:', fileErr.message);
    }

    // Send email notification (optional - can be disabled if not needed)
    try {
      const emailData = formatInspectionEmail({ ...meta, answers });
      const recipientEmail = meta.Email || 'admin@btbrestaurants.com';
      
      await sendEmail({
        to: recipientEmail,
        subject: emailData.subject,
        text: emailData.text,
        html: emailData.html
      });
      
      console.log(`Inspection saved to database and emailed: ${meta.Location} by ${meta.Inspector} (ID: ${savedInspection.id})`);
    } catch (emailErr) {
      // Email is optional - don't fail the submission if email fails
      console.warn('Email failed but inspection was saved:', emailErr.message);
    }
    
    return res.json({ 
      ok: true, 
      id: savedInspection.id, 
      message: 'Inspection submitted successfully!',
      emailSent: meta.Email
    });
  } catch (e) {
    console.error('Error submitting inspection:', e);
    return res.status(500).json({ 
      ok: false, 
      error: 'Failed to submit inspection. Please try again.' 
    });
  }
});

// Get inspections with filtering - for dashboard (protected)
app.get('/api/inspections', requireAuth, async (req, res) => {
  try {
    const { location, startDate, endDate, limit = 50, offset = 0 } = req.query;
    
    // Build filter conditions
    const conditions = [];
    if (location) {
      conditions.push(eq(inspections.location, location));
    }
    if (startDate) {
      conditions.push(gte(inspections.inspectionDate, startDate));
    }
    if (endDate) {
      conditions.push(lte(inspections.inspectionDate, endDate));
    }
    
    // Query with filters
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const results = await db
      .select()
      .from(inspections)
      .where(whereClause)
      .orderBy(desc(inspections.submittedAt))
      .limit(parseInt(limit))
      .offset(parseInt(offset));
    
    // Get total count
    const [{ count }] = await db
      .select({ count: sql`count(*)` })
      .from(inspections)
      .where(whereClause);
    
    return res.json({ 
      ok: true, 
      inspections: results, 
      total: parseInt(count),
      page: Math.floor(offset / limit) + 1,
      totalPages: Math.ceil(count / limit)
    });
  } catch (e) {
    console.error('Error reading inspections:', e);
    return res.status(500).json({ ok: false, error: 'Failed to read inspection data' });
  }
});

// Get single inspection by ID (protected)
app.get('/api/inspections/:id', requireAuth, async (req, res) => {
  try {
    const [inspection] = await db
      .select()
      .from(inspections)
      .where(eq(inspections.id, parseInt(req.params.id)));
    
    if (!inspection) {
      return res.status(404).json({ ok: false, error: 'Inspection not found' });
    }
    
    return res.json({ ok: true, inspection });
  } catch (e) {
    console.error('Error reading inspection:', e);
    return res.status(500).json({ ok: false, error: 'Failed to read inspection' });
  }
});

// Get locations list
app.get('/api/locations', async (req, res) => {
  try {
    const results = await db
      .select()
      .from(locations)
      .where(eq(locations.isActive, 1))
      .orderBy(locations.name);
    
    return res.json({ ok: true, locations: results });
  } catch (e) {
    console.error('Error reading locations:', e);
    return res.status(500).json({ ok: false, error: 'Failed to read locations' });
  }
});

// Test email endpoint
app.post('/api/test-email', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ ok: false, error: 'Email address required' });
    }
    
    await sendEmail({
      to: email,
      subject: 'BTB Inspection App - Test Email',
      text: 'This is a test email from your BTB Inspection App. Email functionality is working correctly!'
    });
    
    return res.json({ ok: true, message: 'Test email sent successfully!' });
  } catch (e) {
    console.error('Test email failed:', e);
    return res.status(500).json({ ok: false, error: 'Failed to send test email' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`BTB Inspection app listening on http://localhost:${PORT}`);
});
