// server.js
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const File = require('./models/File');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 4000;

// ensure uploads dir exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('Created uploads folder at', uploadsDir);
}

// Serve static frontend (public folder) and uploaded files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadsDir));

// allow JSON body and CORS
app.use(express.json());
app.use(cors());

// MongoDB connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/file_uploads';
mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  const db = mongoose.connection;
  console.log('MongoDB connected');
  try {
    console.log('Using database:', db.name, 'at', MONGO_URI.split('/').pop());
  } catch (e) { /* ignore */ }
})
.catch(err => {
  console.error('MongoDB error:', err);
});

// Multer storage (absolute path)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const safeName = file.originalname.replace(/\s+/g, '_');
    cb(null, uniqueSuffix + '-' + safeName);
  }
});
const upload = multer({ storage });


// Upload endpoint — saves to disk then to MongoDB and returns the saved doc
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const fileDoc = new File({
      name: { original: req.file.originalname, display: req.file.originalname },
  storedName: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      path: `/uploads/${req.file.filename}`,
      uploadDate: new Date()
    });

    // save and catch DB errors explicitly
    let saved;
    try {
      saved = await fileDoc.save();
      console.log('Saved file doc to MongoDB:', saved);
    } catch (saveErr) {
      console.error('Error saving file doc to MongoDB:', saveErr);
      // attempt to remove file from disk to avoid orphan files
      try { fs.unlinkSync(path.join(uploadsDir, req.file.filename)); console.log('Removed uploaded file due to DB save error'); } catch (e) {}
      return res.status(500).json({ error: 'Failed to save file metadata to database', details: saveErr.message });
    }

    return res.json({ message: 'File uploaded and saved to DB', file: saved });
  } catch (err) {
    console.error('Upload handler error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Normal files list (same as before)
app.get('/api/files', async (req, res) => {
  try {
    const files = await File.find().sort({ uploadDate: -1 });
    res.json(files);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Debug endpoint: return raw DB documents (quick verification)
app.get('/api/files/raw', async (req, res) => {
  try {
    const files = await File.find().lean().sort({ uploadDate: -1 });
    // show entire document objects (lean() returns plain objects)
    res.json({ count: files.length, docs: files });
  } catch (err) {
    console.error('Error fetching raw files:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete file by id (removes file from disk and DB)
app.delete('/api/files/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const fileDoc = await File.findById(id);
    if (!fileDoc) return res.status(404).json({ error: 'File not found' });

    const filePath = path.join(uploadsDir, fileDoc.storedName);
    fs.unlink(filePath, async (err) => {
      if (err && err.code !== 'ENOENT') {
        console.error('Error removing file from disk:', err);
        return res.status(500).json({ error: 'Could not delete file from disk' });
      }

      // remove from DB
      await File.findByIdAndDelete(id);
      return res.json({ message: 'File deleted' });
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

