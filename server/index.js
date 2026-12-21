const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { getLoginStatus, claimSpin, getReelNames, getStats } = require('./store');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/stats', (_req, res) => {
  try {
    return res.json(getStats());
  } catch (err) {
    console.error('Stats error:', err);
    return res.status(500).json({ error: 'Unable to load match stats.' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Please enter your work email address.' });
    }

    const result = await getLoginStatus(email);
    if (!result.found) {
      return res.status(401).json({
        error: 'Access denied. This email is not registered in the Secret Santa directory.',
      });
    }

    const reelNames = result.alreadyAllotted ? [] : getReelNames(email);

    return res.json({
      employee: result.employee,
      alreadyAllotted: result.alreadyAllotted,
      reelNames,
      totalParticipants: result.totalParticipants,
      allottedCount: result.allottedCount,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Server error while verifying email.' });
  }
});

app.post('/api/spin', async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Email is required.' });
    }

    const result = await claimSpin(email);
    if (result.status === 'unauthorized') {
      return res.status(401).json({
        error: 'Access denied. This email is not registered in the Secret Santa directory.',
      });
    }

    if (result.status === 'already_allotted') {
      return res.status(409).json({
        alreadyAllotted: true,
        message: 'Your Secret Santa match has already been allotted.',
      });
    }

    return res.json({
      alreadyAllotted: false,
      recipientName: result.recipientName,
    });
  } catch (err) {
    console.error('Spin error:', err);
    return res.status(500).json({ error: 'Server error while assigning Secret Santa match.' });
  }
});

// Serve built React app in production
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Secret Santa server running on http://0.0.0.0:${PORT}`);
});
