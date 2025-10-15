// routes/resumeRoutes.js - API Routes for Resume Management
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { Resume } = require('../database/database');
const resumeParser = require('../services/resumeParser');

// Configure multer
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = './uploads';
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (err) {
      cb(err);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf|txt/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    if (extname) {
      return cb(null, true);
    }
    cb(new Error('Only PDF and TXT files are allowed'));
  },
  limits: { fileSize: 10 * 1024 * 1024 }
});

// Upload and parse resume
router.post('/upload', upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Parse the resume
    const parsedData = await resumeParser.parseResume(req.file.path);

    if (!parsedData.success) {
      return res.status(400).json({ error: 'Failed to parse resume', details: parsedData.error });
    }

    // Save to database
    const resume = new Resume({
      fileName: req.file.originalname,
      filePath: req.file.path,
      parsedData: {
        name: parsedData.name,
        email: parsedData.email,
        phone: parsedData.phone,
        skills: parsedData.skills,
        experience: parsedData.experience,
        education: parsedData.education,
        yearsOfExperience: parsedData.yearsOfExperience,
        rawText: parsedData.rawText
      },
      status: 'parsed'
    });

    await resume.save();

    res.json({
      message: 'Resume uploaded and parsed successfully',
      resumeId: resume._id,
      parsedData: {
        name: parsedData.name,
        email: parsedData.email,
        skills: parsedData.skills,
        yearsOfExperience: parsedData.yearsOfExperience,
        education: parsedData.education
      }
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload resume', details: error.message });
  }
});

// Upload multiple resumes
router.post('/upload-multiple', upload.array('resumes', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const results = [];
    const errors = [];

    for (const file of req.files) {
      try {
        const parsedData = await resumeParser.parseResume(file.path);

        if (parsedData.success) {
          const resume = new Resume({
            fileName: file.originalname,
            filePath: file.path,
            parsedData: {
              name: parsedData.name,
              email: parsedData.email,
              phone: parsedData.phone,
              skills: parsedData.skills,
              experience: parsedData.experience,
              education: parsedData.education,
              yearsOfExperience: parsedData.yearsOfExperience,
              rawText: parsedData.rawText
            },
            status: 'parsed'
          });

          await resume.save();
          results.push({
            fileName: file.originalname,
            resumeId: resume._id,
            status: 'success'
          });
        } else {
          errors.push({
            fileName: file.originalname,
            error: parsedData.error
          });
        }
      } catch (error) {
        errors.push({
          fileName: file.originalname,
          error: error.message
        });
      }
    }

    res.json({
      message: `Processed ${results.length} resumes successfully`,
      successful: results,
      failed: errors
    });

  } catch (error) {
    console.error('Multiple upload error:', error);
    res.status(500).json({ error: 'Failed to upload resumes', details: error.message });
  }
});

// Get all resumes
router.get('/', async (req, res) => {
  try {
    const resumes = await Resume.find()
      .select('-parsedData.rawText')
      .sort({ uploadDate: -1 });
    
    res.json({
      count: resumes.length,
      resumes
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch resumes', details: error.message });
  }
});

// Get single resume by ID
router.get('/:id', async (req, res) => {
  try {
    const resume = await Resume.findById(req.params.id);
    
    if (!resume) {
      return res.status(404).json({ error: 'Resume not found' });
    }
    
    res.json(resume);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch resume', details: error.message });
  }
});

// Delete resume
router.delete('/:id', async (req, res) => {
  try {
    const resume = await Resume.findById(req.params.id);
    
    if (!resume) {
      return res.status(404).json({ error: 'Resume not found' });
    }
    
    // Delete file from disk
    try {
      await fs.unlink(resume.filePath);
    } catch (err) {
      console.error('Error deleting file:', err);
    }
    
    await Resume.findByIdAndDelete(req.params.id);
    
    res.json({ message: 'Resume deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete resume', details: error.message });
  }
});

module.exports = router;