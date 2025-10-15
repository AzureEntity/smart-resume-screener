// database/database.js - MongoDB Schema and Connection
const mongoose = require('mongoose');

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/resume_screener', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`📦 MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Resume Schema
const resumeSchema = new mongoose.Schema({
  fileName: {
    type: String,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  uploadDate: {
    type: Date,
    default: Date.now
  },
  parsedData: {
    name: String,
    email: String,
    phone: String,
    skills: [String],
    experience: [{
      description: String
    }],
    education: [{
      degree: String,
      context: String
    }],
    yearsOfExperience: Number,
    rawText: String
  },
  status: {
    type: String,
    enum: ['uploaded', 'parsed', 'analyzed', 'failed'],
    default: 'uploaded'
  }
}, {
  timestamps: true
});

// Job Description Schema
const jobDescriptionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  requiredSkills: [String],
  experienceRequired: Number,
  location: String,
  company: String,
  createdDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['active', 'closed'],
    default: 'active'
  }
}, {
  timestamps: true
});

// Analysis Result Schema
const analysisSchema = new mongoose.Schema({
  resumeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume',
    required: true
  },
  jobDescriptionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'JobDescription',
    required: true
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 10
  },
  matchedSkills: [String],
  missingSkills: [String],
  strengths: [String],
  concerns: [String],
  recommendation: String,
  justification: [String],
  analysisDate: {
    type: Date,
    default: Date.now
  },
  llmProvider: String,
  llmModel: String
}, {
  timestamps: true
});

// Add indexes for better query performance
resumeSchema.index({ uploadDate: -1 });
resumeSchema.index({ 'parsedData.email': 1 });
analysisSchema.index({ resumeId: 1, jobDescriptionId: 1 });
analysisSchema.index({ score: -1 });

// Models
const Resume = mongoose.model('Resume', resumeSchema);
const JobDescription = mongoose.model('JobDescription', jobDescriptionSchema);
const Analysis = mongoose.model('Analysis', analysisSchema);

module.exports = {
  connectDB,
  Resume,
  JobDescription,
  Analysis
};