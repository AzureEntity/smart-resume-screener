# Smart Resume Screener

An AI-powered resume screening and candidate matching system that intelligently parses resumes, extracts structured data, and matches candidates with job descriptions using LLM technology.

## 🎯 Features

- **Resume Parsing**: Automatically extract structured data from PDF/TXT resumes
- **AI-Powered Matching**: Uses OpenAI GPT-4 or Anthropic Claude for semantic analysis
- **Intelligent Scoring**: 1-10 match score with detailed justification
- **Skill Matching**: Identifies matched and missing skills
- **Batch Processing**: Upload and analyze multiple resumes simultaneously
- **Analytics Dashboard**: Visualize candidate statistics and distributions
- **RESTful API**: Complete backend API for integration

## 🏗️ Architecture

```
smart-resume-screener/
├── backend/
│   ├── server.js                 # Express server entry point
│   ├── database/
│   │   └── database.js          # MongoDB schemas and connection
│   ├── services/
│   │   ├── resumeParser.js      # Resume parsing logic
│   │   └── llmService.js        # LLM integration (OpenAI/Claude)
│   ├── routes/
│   │   ├── resumeRoutes.js      # Resume management endpoints
│   │   └── analysisRoutes.js    # Analysis endpoints
│   ├── uploads/                 # Uploaded resume files
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Main React application
│   │   └── index.js
│   ├── public/
│   ├── package.json
│   └── .env
│
└── README.md
```

## 🚀 Installation & Setup

### Prerequisites

- Node.js >= 16.0.0
- MongoDB (local or Atlas)
- OpenAI API Key or Anthropic API Key

### Backend Setup

1. **Navigate to backend directory**
```bash
cd backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**
```bash
cp .env.example .env
```

Edit `.env` file:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/resume_screener
LLM_PROVIDER=openai
OPENAI_API_KEY=your_openai_api_key
```

4. **Start MongoDB**
```bash
# Local MongoDB
mongod

# Or use MongoDB Atlas connection string in .env
```

5. **Run the server**
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

Server will run on `http://localhost:5000`

### Frontend Setup

1. **Navigate to frontend directory**
```bash
cd frontend
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment**
```bash
echo "REACT_APP_API_URL=http://localhost:5000/api" > .env
```

4. **Start the application**
```bash
npm start
```

Frontend will run on `http://localhost:3000`

## 📡 API Endpoints

### Resume Management

#### Upload Single Resume
```http
POST /api/resumes/upload
Content-Type: multipart/form-data

Body: { resume: <file> }
```

#### Upload Multiple Resumes
```http
POST /api/resumes/upload-multiple
Content-Type: multipart/form-data

Body: { resumes: [<file1>, <file2>, ...] }
```

#### Get All Resumes
```http
GET /api/resumes
```

#### Get Resume by ID
```http
GET /api/resumes/:id
```

#### Delete Resume
```http
DELETE /api/resumes/:id
```

### Analysis

#### Analyze Resumes
```http
POST /api/analysis/analyze
Content-Type: application/json

{
  "jobDescription": "Job description text...",
  "resumeIds": ["resume_id_1", "resume_id_2"]
}
```

Response:
```json
{
  "message": "Analysis completed",
  "jobDescriptionId": "job_id",
  "totalAnalyzed": 2,
  "results": [
    {
      "resumeId": "resume_id_1",
      "name": "John Doe",
      "fileName": "john_resume.pdf",
      "status": "success",
      "analysis": {
        "score": 8.5,
        "matchedSkills": ["Python", "React", "AWS"],
        "missingSkills": ["Kubernetes"],
        "strengths": ["Strong technical background", "Leadership experience"],
        "concerns": ["Limited cloud experience"],
        "recommendation": "Yes - Excellent match",
        "justification": ["Strong alignment with requirements", "8 years of experience"]
      }
    }
  ]
}
```

#### Get Analysis Statistics
```http
GET /api/analysis/stats/:jobId
```

#### Get Top Candidates
```http
GET /api/analysis/top-candidates/:jobId?limit=10&minScore=7
```

## 🤖 LLM Integration

### Prompt Structure

The system uses carefully crafted prompts for accurate candidate assessment:

```
Analyze the following resume against the job description and provide a detailed assessment.

JOB DESCRIPTION:
[Job description text]

CANDIDATE PROFILE:
Name: [Name]
Skills: [Skills list]
Experience: [Years]
Education: [Degrees]

Please provide:
1. MATCH_SCORE: Rate from 1-10
2. MATCHED_SKILLS: Skills that match
3. MISSING_SKILLS: Critical gaps
4. STRENGTHS: 2-3 key strengths
5. CONCERNS: Potential issues
6. RECOMMENDATION: Interview decision
```

### Switching LLM Providers

**OpenAI (GPT-4)**
```env
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
```

**Anthropic (Claude)**
```env
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
```

### Fallback Mode

If LLM API fails, the system automatically falls back to rule-based scoring:
- Skill matching: 40% weight
- Experience level: 30% weight
- Education: 30% weight

## 📊 Database Schema

### Resume Collection
```javascript
{
  fileName: String,
  filePath: String,
  uploadDate: Date,
  parsedData: {
    name: String,
    email: String,
    phone: String,
    skills: [String],
    experience: [{ description: String }],
    education: [{ degree: String, context: String }],
    yearsOfExperience: Number
  },
  status: 'uploaded' | 'parsed' | 'analyzed' | 'failed'
}
```

### Analysis Collection
```javascript
{
  resumeId: ObjectId,
  jobDescriptionId: ObjectId,
  score: Number (0-10),
  matchedSkills: [String],
  missingSkills: [String],
  strengths: [String],
  concerns: [String],
  recommendation: String,
  justification: [String],
  analysisDate: Date,
  llmProvider: String,
  llmModel: String
}
```

## 🎨 Frontend Features

1. **Upload Interface**: Drag-and-drop file upload with progress tracking
2. **Job Description Input**: Rich text area for job requirements
3. **Results Dashboard**: Ranked list of candidates with detailed analysis
4. **Statistics View**: Visual analytics and candidate distribution
5. **Responsive Design**: Works on desktop, tablet, and mobile

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## 🔒 Security Considerations

- File upload validation (size, type)
- Input sanitization
- API rate limiting (recommended)
- Environment variable protection
- Database query injection prevention

## 📈 Performance Optimization

- Resume parsing uses streaming for large files
- Database indexing on frequently queried fields
- Batch processing for multiple resumes
- Caching of LLM responses (optional)

## 🐛 Troubleshooting

**MongoDB Connection Error**
```bash
# Check if MongoDB is running
mongosh

# Or verify Atlas connection string
```

**LLM API Errors**
- Verify API key is correct
- Check API rate limits
- System falls back to rule-based scoring

**File Upload Issues**
- Ensure `uploads/` directory exists and is writable
- Check file size limits in `.env`

## 📝 Demo Video Script

1. **Introduction** (30s)
   - Overview of the application
   - Problem it solves

2. **Upload & Parse** (30s)
   - Upload multiple resumes
   - Show parsing results

3. **AI Analysis** (60s)
   - Input job description
   - Run analysis
   - Show ranked results with justifications

4. **Statistics** (30s)
   - Navigate to analytics dashboard
   - Show score distribution and insights

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 👥 Author

Your Name - [GitHub](https://github.com/yourusername)

## 🙏 Acknowledgments

- OpenAI for GPT-4 API
- Anthropic for Claude API
- pdf-parse library for PDF extraction
- Express.js and React communities
