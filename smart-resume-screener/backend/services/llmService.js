// services/llmService.js - LLM Integration for Resume Matching
const axios = require('axios');

class LLMService {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY;
    this.provider = process.env.LLM_PROVIDER || 'openai'; // 'openai' or 'anthropic'
  }

  async analyzeResumeMatch(resumeData, jobDescription) {
    try {
      if (this.provider === 'anthropic') {
        return await this.analyzeWithClaude(resumeData, jobDescription);
      } else {
        return await this.analyzeWithOpenAI(resumeData, jobDescription);
      }
    } catch (error) {
      console.error('LLM Analysis Error:', error.message);
      // Fallback to rule-based scoring if LLM fails
      return this.fallbackAnalysis(resumeData, jobDescription);
    }
  }

  async analyzeWithOpenAI(resumeData, jobDescription) {
    const prompt = this.buildPrompt(resumeData, jobDescription);
    
    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are an expert technical recruiter analyzing resume-job matches. Provide structured, objective assessments.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1000
      },
      {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const analysis = response.data.choices[0].message.content;
    return this.parseAnalysis(analysis);
  }

  async analyzeWithClaude(resumeData, jobDescription) {
    const prompt = this.buildPrompt(resumeData, jobDescription);
    
    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      },
      {
        headers: {
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json'
        }
      }
    );

    const analysis = response.data.content[0].text;
    return this.parseAnalysis(analysis);
  }

  buildPrompt(resumeData, jobDescription) {
    return `Analyze the following resume against the job description and provide a detailed assessment.

JOB DESCRIPTION:
${jobDescription}

CANDIDATE PROFILE:
Name: ${resumeData.name}
Email: ${resumeData.email}
Years of Experience: ${resumeData.yearsOfExperience}

Skills: ${resumeData.skills.join(', ')}

Education: ${resumeData.education.map(e => e.degree).join(', ')}

Experience Summary:
${resumeData.experience.map(e => e.description).join('\n')}

Please provide:
1. MATCH_SCORE: Rate the overall fit from 1-10 (be critical and realistic)
2. MATCHED_SKILLS: List the key skills that match the job requirements
3. MISSING_SKILLS: List critical skills that are missing
4. STRENGTHS: 2-3 key strengths this candidate brings
5. CONCERNS: 1-2 potential concerns or gaps
6. RECOMMENDATION: Should we interview? (Yes/No/Maybe with brief explanation)

Format your response as:
MATCH_SCORE: [score]
MATCHED_SKILLS: [skill1, skill2, ...]
MISSING_SKILLS: [skill1, skill2, ...]
STRENGTHS:
- [strength 1]
- [strength 2]
CONCERNS:
- [concern 1]
RECOMMENDATION: [Yes/No/Maybe] - [explanation]`;
  }

  parseAnalysis(analysisText) {
    const result = {
      score: 5.0,
      matchedSkills: [],
      missingSkills: [],
      strengths: [],
      concerns: [],
      recommendation: 'Maybe',
      justification: []
    };

    try {
      // Extract score
      const scoreMatch = analysisText.match(/MATCH_SCORE:\s*(\d+(?:\.\d+)?)/i);
      if (scoreMatch) {
        result.score = parseFloat(scoreMatch[1]);
      }

      // Extract matched skills
      const matchedMatch = analysisText.match(/MATCHED_SKILLS:\s*(.+?)(?=\n[A-Z_]+:|$)/is);
      if (matchedMatch) {
        result.matchedSkills = matchedMatch[1]
          .split(/[,\n]/)
          .map(s => s.trim())
          .filter(s => s && s.length > 1);
      }

      // Extract missing skills
      const missingMatch = analysisText.match(/MISSING_SKILLS:\s*(.+?)(?=\n[A-Z_]+:|$)/is);
      if (missingMatch) {
        result.missingSkills = missingMatch[1]
          .split(/[,\n]/)
          .map(s => s.trim())
          .filter(s => s && s.length > 1);
      }

      // Extract strengths
      const strengthsMatch = analysisText.match(/STRENGTHS:\s*(.+?)(?=\n[A-Z_]+:|$)/is);
      if (strengthsMatch) {
        result.strengths = strengthsMatch[1]
          .split(/\n/)
          .map(s => s.replace(/^[-•*]\s*/, '').trim())
          .filter(s => s && s.length > 5);
      }

      // Extract concerns
      const concernsMatch = analysisText.match(/CONCERNS:\s*(.+?)(?=\n[A-Z_]+:|$)/is);
      if (concernsMatch) {
        result.concerns = concernsMatch[1]
          .split(/\n/)
          .map(s => s.replace(/^[-•*]\s*/, '').trim())
          .filter(s => s && s.length > 5);
      }

      // Extract recommendation
      const recommendationMatch = analysisText.match(/RECOMMENDATION:\s*(.+)/i);
      if (recommendationMatch) {
        result.recommendation = recommendationMatch[1].trim();
      }

      // Build justification
      result.justification = [
        ...result.strengths.map(s => `✓ ${s}`),
        ...result.concerns.map(c => `⚠ ${c}`)
      ];

    } catch (error) {
      console.error('Error parsing analysis:', error);
    }

    return result;
  }

  fallbackAnalysis(resumeData, jobDescription) {
    // Rule-based scoring when LLM is unavailable
    const jobSkills = this.extractSkillsFromText(jobDescription);
    const matchedSkills = resumeData.skills.filter(skill =>
      jobSkills.some(js => js.toLowerCase() === skill.toLowerCase())
    );

    const skillScore = (matchedSkills.length / Math.max(jobSkills.length, 1)) * 4;
    const experienceScore = Math.min(resumeData.yearsOfExperience / 5, 1) * 3;
    const educationScore = resumeData.education.length > 0 ? 2 : 1;
    
    const totalScore = Math.min(10, skillScore + experienceScore + educationScore);

    return {
      score: parseFloat(totalScore.toFixed(1)),
      matchedSkills: matchedSkills,
      missingSkills: jobSkills.filter(js => 
        !matchedSkills.some(ms => ms.toLowerCase() === js.toLowerCase())
      ).slice(0, 5),
      strengths: this.generateStrengths(resumeData, matchedSkills),
      concerns: this.generateConcerns(resumeData, matchedSkills, jobSkills),
      recommendation: totalScore >= 7 ? 'Yes - Good match' : totalScore >= 5 ? 'Maybe - Partial match' : 'No - Insufficient match',
      justification: this.generateJustification(resumeData, matchedSkills, totalScore)
    };
  }

  extractSkillsFromText(text) {
    const commonSkills = [
      'Python', 'JavaScript', 'Java', 'React', 'Node.js', 'AWS', 'Docker',
      'Kubernetes', 'SQL', 'MongoDB', 'Machine Learning', 'Git', 'Agile'
    ];
    
    return commonSkills.filter(skill =>
      text.toLowerCase().includes(skill.toLowerCase())
    );
  }

  generateStrengths(resumeData, matchedSkills) {
    const strengths = [];
    
    if (matchedSkills.length >= 5) {
      strengths.push('Strong technical skill alignment with job requirements');
    }
    
    if (resumeData.yearsOfExperience >= 5) {
      strengths.push('Extensive professional experience in the field');
    }
    
    if (resumeData.education.some(e => /Master|PhD|MS/i.test(e.degree))) {
      strengths.push('Advanced education qualification');
    }
    
    return strengths.slice(0, 3);
  }

  generateConcerns(resumeData, matchedSkills, jobSkills) {
    const concerns = [];
    
    if (matchedSkills.length < jobSkills.length * 0.5) {
      concerns.push('Several key skills from job description are missing');
    }
    
    if (resumeData.yearsOfExperience < 2) {
      concerns.push('Limited professional experience');
    }
    
    return concerns.slice(0, 2);
  }

  generateJustification(resumeData, matchedSkills, score) {
    const justifications = [];
    
    if (score >= 7) {
      justifications.push('Strong overall match with key requirements');
    } else if (score >= 5) {
      justifications.push('Moderate match with some gaps');
    } else {
      justifications.push('Limited alignment with job requirements');
    }
    
    justifications.push(`${matchedSkills.length} matching technical skills identified`);
    justifications.push(`${resumeData.yearsOfExperience} years of relevant experience`);
    
    return justifications;
  }
}

module.exports = new LLMService();