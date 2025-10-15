// routes/analysisRoutes.js - API Routes for Resume Analysis
const express = require('express');
const router = express.Router();
const { Resume, JobDescription, Analysis } = require('../database/database');
const llmService = require('../services/llmService');

// Analyze resumes against job description
router.post('/analyze', async (req, res) => {
  try {
    const { jobDescription, resumeIds } = req.body;

    if (!jobDescription || !resumeIds || resumeIds.length === 0) {
      return res.status(400).json({ 
        error: 'Job description and resume IDs are required' 
      });
    }

    // Save job description
    const jobDoc = new JobDescription({
      title: 'Job Analysis',
      description: jobDescription,
      requiredSkills: []
    });
    await jobDoc.save();

    const results = [];

    // Analyze each resume
    for (const resumeId of resumeIds) {
      try {
        const resume = await Resume.findById(resumeId);
        
        if (!resume) {
          results.push({
            resumeId,
            status: 'failed',
            error: 'Resume not found'
          });
          continue;
        }

        // Perform LLM analysis
        const analysis = await llmService.analyzeResumeMatch(
          resume.parsedData,
          jobDescription
        );

        // Save analysis to database
        const analysisDoc = new Analysis({
          resumeId: resume._id,
          jobDescriptionId: jobDoc._id,
          score: analysis.score,
          matchedSkills: analysis.matchedSkills,
          missingSkills: analysis.missingSkills,
          strengths: analysis.strengths,
          concerns: analysis.concerns,
          recommendation: analysis.recommendation,
          justification: analysis.justification,
          llmProvider: process.env.LLM_PROVIDER || 'fallback',
          llmModel: process.env.LLM_PROVIDER === 'anthropic' ? 'claude-3-5-sonnet' : 'gpt-4'
        });

        await analysisDoc.save();

        // Update resume status
        resume.status = 'analyzed';
        await resume.save();

        results.push({
          resumeId: resume._id,
          name: resume.parsedData.name,
          fileName: resume.fileName,
          status: 'success',
          analysis: {
            score: analysis.score,
            matchedSkills: analysis.matchedSkills,
            missingSkills: analysis.missingSkills,
            strengths: analysis.strengths,
            concerns: analysis.concerns,
            recommendation: analysis.recommendation,
            justification: analysis.justification
          }
        });

      } catch (error) {
        console.error(`Error analyzing resume ${resumeId}:`, error);
        results.push({
          resumeId,
          status: 'failed',
          error: error.message
        });
      }
    }

    // Sort results by score
    results.sort((a, b) => {
      if (a.analysis && b.analysis) {
        return b.analysis.score - a.analysis.score;
      }
      return 0;
    });

    res.json({
      message: 'Analysis completed',
      jobDescriptionId: jobDoc._id,
      totalAnalyzed: results.filter(r => r.status === 'success').length,
      results
    });

  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ 
      error: 'Failed to analyze resumes', 
      details: error.message 
    });
  }
});

// Get analysis by job description ID
router.get('/job/:jobId', async (req, res) => {
  try {
    const analyses = await Analysis.find({ jobDescriptionId: req.params.jobId })
      .populate('resumeId', 'fileName parsedData.name parsedData.email')
      .sort({ score: -1 });

    const jobDescription = await JobDescription.findById(req.params.jobId);

    res.json({
      jobDescription,
      count: analyses.length,
      analyses
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch analyses', 
      details: error.message 
    });
  }
});

// Get analysis by resume ID
router.get('/resume/:resumeId', async (req, res) => {
  try {
    const analyses = await Analysis.find({ resumeId: req.params.resumeId })
      .populate('jobDescriptionId', 'title description')
      .sort({ analysisDate: -1 });

    res.json({
      count: analyses.length,
      analyses
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch analyses', 
      details: error.message 
    });
  }
});

// Get top candidates for a job
router.get('/top-candidates/:jobId', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const minScore = parseFloat(req.query.minScore) || 0;

    const topCandidates = await Analysis.find({
      jobDescriptionId: req.params.jobId,
      score: { $gte: minScore }
    })
      .populate('resumeId', 'fileName parsedData')
      .sort({ score: -1 })
      .limit(limit);

    res.json({
      count: topCandidates.length,
      candidates: topCandidates
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch top candidates', 
      details: error.message 
    });
  }
});

// Get analytics/statistics
router.get('/stats/:jobId', async (req, res) => {
  try {
    const analyses = await Analysis.find({ jobDescriptionId: req.params.jobId });

    if (analyses.length === 0) {
      return res.json({
        message: 'No analyses found',
        stats: null
      });
    }

    const scores = analyses.map(a => a.score);
    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    const maxScore = Math.max(...scores);
    const minScore = Math.min(...scores);

    const recommendedCount = analyses.filter(a => 
      a.recommendation && a.recommendation.toLowerCase().includes('yes')
    ).length;

    // Get most common matched skills
    const allMatchedSkills = analyses.flatMap(a => a.matchedSkills);
    const skillCounts = {};
    allMatchedSkills.forEach(skill => {
      skillCounts[skill] = (skillCounts[skill] || 0) + 1;
    });

    const topSkills = Object.entries(skillCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([skill, count]) => ({ skill, count }));

    res.json({
      stats: {
        totalCandidates: analyses.length,
        averageScore: avgScore.toFixed(2),
        maxScore: maxScore.toFixed(1),
        minScore: minScore.toFixed(1),
        recommendedCandidates: recommendedCount,
        recommendationRate: ((recommendedCount / analyses.length) * 100).toFixed(1) + '%',
        topMatchedSkills: topSkills,
        scoreDistribution: {
          excellent: analyses.filter(a => a.score >= 8).length,
          good: analyses.filter(a => a.score >= 6 && a.score < 8).length,
          average: analyses.filter(a => a.score >= 4 && a.score < 6).length,
          poor: analyses.filter(a => a.score < 4).length
        }
      }
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch statistics', 
      details: error.message 
    });
  }
});

module.exports = router;