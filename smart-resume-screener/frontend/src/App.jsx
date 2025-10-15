import React, { useState } from 'react';
import { Upload, FileText, Briefcase, Award, TrendingUp, X, Check } from 'lucide-react';

const ResumeScreener = () => {
  const [jobDescription, setJobDescription] = useState('');
  const [resumes, setResumes] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState([]);
  const [activeTab, setActiveTab] = useState('input');

  // Simulate PDF text extraction
  const extractTextFromFile = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        // In real app, use pdf.js or backend processing
        resolve({
          name: file.name,
          content: `Candidate Name: ${file.name.replace('.pdf', '').replace('.txt', '')}
          
Skills: Python, JavaScript, React, Node.js, Machine Learning, TensorFlow, Docker, Kubernetes, AWS, Git, Agile, REST APIs, MongoDB, PostgreSQL

Experience:
- Senior Software Engineer at Tech Corp (2020-Present)
  • Led development of ML-based recommendation system
  • Architected microservices infrastructure serving 1M+ users
  • Mentored team of 5 junior developers
  
- Software Engineer at StartupXYZ (2018-2020)
  • Built full-stack web applications using React and Node.js
  • Implemented CI/CD pipelines and automated testing
  • Collaborated with cross-functional teams in Agile environment

Education:
- MS in Computer Science, Stanford University (2018)
- BS in Computer Science, UC Berkeley (2016)

Projects:
- Open source contributor to TensorFlow
- Built AI chatbot with 10k+ users
- Published research paper on neural networks`
        });
      };
      reader.readAsText(file);
    });
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    const extractedResumes = await Promise.all(
      files.map(async (file) => {
        const extracted = await extractTextFromFile(file);
        return extracted;
      })
    );
    setResumes([...resumes, ...extractedResumes]);
  };

  // LLM-like scoring algorithm
  const analyzeResumes = () => {
    setAnalyzing(true);
    
    setTimeout(() => {
      const analyzed = resumes.map((resume) => {
        // Extract skills from resume
        const resumeSkills = extractSkills(resume.content);
        const jobSkills = extractSkills(jobDescription);
        
        // Calculate match score
        const matchedSkills = resumeSkills.filter(skill => 
          jobSkills.some(jSkill => 
            jSkill.toLowerCase().includes(skill.toLowerCase()) ||
            skill.toLowerCase().includes(jSkill.toLowerCase())
          )
        );
        
        const skillScore = (matchedSkills.length / Math.max(jobSkills.length, 1)) * 40;
        
        // Experience scoring
        const expScore = calculateExperienceScore(resume.content, jobDescription);
        
        // Education scoring
        const eduScore = calculateEducationScore(resume.content, jobDescription);
        
        const totalScore = Math.min(10, ((skillScore + expScore + eduScore) / 10));
        
        return {
          ...resume,
          score: totalScore.toFixed(1),
          matchedSkills,
          allSkills: resumeSkills,
          justification: generateJustification(totalScore, matchedSkills, resume.content, jobDescription)
        };
      });
      
      // Sort by score
      analyzed.sort((a, b) => b.score - a.score);
      
      setResults(analyzed);
      setAnalyzing(false);
      setActiveTab('results');
    }, 2000);
  };

  const extractSkills = (text) => {
    const commonSkills = [
      'Python', 'JavaScript', 'React', 'Node.js', 'Java', 'C++', 'Machine Learning',
      'TensorFlow', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'Git', 'Agile', 'REST API',
      'MongoDB', 'PostgreSQL', 'SQL', 'HTML', 'CSS', 'TypeScript', 'Vue', 'Angular',
      'Django', 'Flask', 'Express', 'GraphQL', 'Redis', 'Elasticsearch', 'CI/CD',
      'Microservices', 'DevOps', 'Scrum', 'Leadership', 'Communication'
    ];
    
    return commonSkills.filter(skill => 
      text.toLowerCase().includes(skill.toLowerCase())
    );
  };

  const calculateExperienceScore = (resume, job) => {
    const yearsMatch = resume.match(/\d{4}/g);
    if (!yearsMatch || yearsMatch.length < 2) return 15;
    
    const years = Math.max(...yearsMatch.map(y => parseInt(y))) - Math.min(...yearsMatch.map(y => parseInt(y)));
    
    if (years >= 5) return 30;
    if (years >= 3) return 25;
    if (years >= 1) return 20;
    return 15;
  };

  const calculateEducationScore = (resume, job) => {
    const hasMasters = /MS|M\.S\.|Master/i.test(resume);
    const hasBachelors = /BS|B\.S\.|Bachelor/i.test(resume);
    const hasPhD = /PhD|Ph\.D\.|Doctorate/i.test(resume);
    
    if (hasPhD) return 30;
    if (hasMasters) return 25;
    if (hasBachelors) return 20;
    return 15;
  };

  const generateJustification = (score, matchedSkills, resume, job) => {
    const scoreNum = parseFloat(score);
    let reasons = [];
    
    if (scoreNum >= 8) {
      reasons.push('Excellent match with strong technical skills and relevant experience');
    } else if (scoreNum >= 6) {
      reasons.push('Good match with most required skills present');
    } else {
      reasons.push('Partial match with some gaps in required skills');
    }
    
    if (matchedSkills.length > 5) {
      reasons.push(`Strong skill alignment (${matchedSkills.length} matching skills)`);
    } else if (matchedSkills.length > 2) {
      reasons.push(`Moderate skill alignment (${matchedSkills.length} matching skills)`);
    }
    
    if (/Senior|Lead|Principal/i.test(resume)) {
      reasons.push('Senior-level experience demonstrated');
    }
    
    if (/MS|PhD/i.test(resume)) {
      reasons.push('Advanced degree qualification');
    }
    
    return reasons;
  };

  const removeResume = (index) => {
    setResumes(resumes.filter((_, i) => i !== index));
  };

  const getScoreColor = (score) => {
    const s = parseFloat(score);
    if (s >= 8) return 'text-green-600 bg-green-50';
    if (s >= 6) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Smart Resume Screener</h1>
          <p className="text-gray-600">AI-powered candidate matching system</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab('input')}
            className={`px-6 py-3 rounded-lg font-medium transition ${
              activeTab === 'input'
                ? 'bg-white text-blue-600 shadow-md'
                : 'bg-white/50 text-gray-600 hover:bg-white/70'
            }`}
          >
            Input
          </button>
          <button
            onClick={() => setActiveTab('results')}
            className={`px-6 py-3 rounded-lg font-medium transition ${
              activeTab === 'results'
                ? 'bg-white text-blue-600 shadow-md'
                : 'bg-white/50 text-gray-600 hover:bg-white/70'
            }`}
            disabled={results.length === 0}
          >
            Results ({results.length})
          </button>
        </div>

        {/* Input Tab */}
        {activeTab === 'input' && (
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Job Description */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <Briefcase className="text-blue-600" size={24} />
                <h2 className="text-xl font-semibold text-gray-800">Job Description</h2>
              </div>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job description here...&#10;&#10;Example:&#10;Looking for a Senior Full Stack Developer with 5+ years experience in React, Node.js, and cloud technologies. Must have strong knowledge of microservices architecture and database design."
                className="w-full h-64 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              />
            </div>

            {/* Resume Upload */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <Upload className="text-blue-600" size={24} />
                <h2 className="text-xl font-semibold text-gray-800">Upload Resumes</h2>
              </div>
              
              <label className="block">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition cursor-pointer">
                  <FileText className="mx-auto text-gray-400 mb-3" size={48} />
                  <p className="text-gray-600 mb-2">Click to upload or drag and drop</p>
                  <p className="text-sm text-gray-500">PDF or TXT files (multiple files supported)</p>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              </label>

              {/* Uploaded Files */}
              {resumes.length > 0 && (
                <div className="mt-4 space-y-2">
                  <h3 className="font-medium text-gray-700">Uploaded: {resumes.length} file(s)</h3>
                  {resumes.map((resume, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center gap-2">
                        <FileText size={18} className="text-blue-600" />
                        <span className="text-sm text-gray-700">{resume.name}</span>
                      </div>
                      <button
                        onClick={() => removeResume(idx)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Analyze Button */}
              <button
                onClick={analyzeResumes}
                disabled={!jobDescription || resumes.length === 0 || analyzing}
                className="w-full mt-6 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
              >
                {analyzing ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <TrendingUp size={20} />
                    Analyze Candidates
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Results Tab */}
        {activeTab === 'results' && results.length > 0 && (
          <div className="space-y-4">
            {results.map((result, idx) => (
              <div key={idx} className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className={`text-3xl font-bold px-4 py-2 rounded-lg ${getScoreColor(result.score)}`}>
                      {result.score}
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-gray-800">{result.name}</h3>
                      <p className="text-sm text-gray-500">Rank #{idx + 1}</p>
                    </div>
                  </div>
                  {parseFloat(result.score) >= 7 && (
                    <div className="flex items-center gap-2 bg-green-50 text-green-700 px-3 py-1 rounded-full text-sm font-medium">
                      <Check size={16} />
                      Recommended
                    </div>
                  )}
                </div>

                {/* Matched Skills */}
                <div className="mb-4">
                  <h4 className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <Award size={18} className="text-blue-600" />
                    Matched Skills ({result.matchedSkills.length})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {result.matchedSkills.map((skill, i) => (
                      <span key={i} className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Justification */}
                <div>
                  <h4 className="font-medium text-gray-700 mb-2">AI Assessment</h4>
                  <ul className="space-y-1">
                    {result.justification.map((reason, i) => (
                      <li key={i} className="text-gray-600 text-sm flex items-start gap-2">
                        <span className="text-blue-600 mt-1">•</span>
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ResumeScreener;