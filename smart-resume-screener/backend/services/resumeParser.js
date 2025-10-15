// services/resumeParser.js - Extract structured data from resumes
const pdf = require('pdf-parse');
const fs = require('fs').promises;
const path = require('path');

class ResumeParser {
  constructor() {
    this.skillKeywords = [
      'Python', 'JavaScript', 'Java', 'C++', 'C#', 'Ruby', 'PHP', 'Swift', 'Kotlin',
      'React', 'Angular', 'Vue', 'Node.js', 'Express', 'Django', 'Flask', 'Spring',
      'Machine Learning', 'Deep Learning', 'AI', 'Data Science', 'TensorFlow', 'PyTorch',
      'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'CI/CD', 'DevOps',
      'MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'Elasticsearch',
      'REST API', 'GraphQL', 'Microservices', 'Agile', 'Scrum',
      'Git', 'GitHub', 'GitLab', 'Jira', 'Jenkins',
      'HTML', 'CSS', 'TypeScript', 'Sass', 'Webpack',
      'SQL', 'NoSQL', 'Linux', 'Unix', 'Bash',
      'Leadership', 'Communication', 'Problem Solving', 'Team Management'
    ];
  }

  async parseResume(filePath) {
    try {
      const ext = path.extname(filePath).toLowerCase();
      let text = '';

      if (ext === '.pdf') {
        const dataBuffer = await fs.readFile(filePath);
        const data = await pdf(dataBuffer);
        text = data.text;
      } else if (ext === '.txt') {
        text = await fs.readFile(filePath, 'utf-8');
      } else {
        throw new Error('Unsupported file format');
      }

      const structured = this.extractStructuredData(text);
      return {
        success: true,
        rawText: text,
        ...structured
      };
    } catch (error) {
      console.error('Error parsing resume:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  extractStructuredData(text) {
    return {
      name: this.extractName(text),
      email: this.extractEmail(text),
      phone: this.extractPhone(text),
      skills: this.extractSkills(text),
      experience: this.extractExperience(text),
      education: this.extractEducation(text),
      yearsOfExperience: this.calculateYearsOfExperience(text)
    };
  }

  extractName(text) {
    // Try to extract name from first few lines
    const lines = text.split('\n').filter(line => line.trim());
    const firstLine = lines[0]?.trim();
    
    // Name is usually in the first line, 2-4 words, capitalized
    if (firstLine && firstLine.length < 50) {
      const words = firstLine.split(/\s+/);
      if (words.length >= 2 && words.length <= 4) {
        return firstLine;
      }
    }
    
    return 'Name not found';
  }

  extractEmail(text) {
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const matches = text.match(emailRegex);
    return matches ? matches[0] : null;
  }

  extractPhone(text) {
    const phoneRegex = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
    const matches = text.match(phoneRegex);
    return matches ? matches[0] : null;
  }

  extractSkills(text) {
    const foundSkills = [];
    const textLower = text.toLowerCase();
    
    this.skillKeywords.forEach(skill => {
      if (textLower.includes(skill.toLowerCase())) {
        foundSkills.push(skill);
      }
    });
    
    return [...new Set(foundSkills)]; // Remove duplicates
  }

  extractExperience(text) {
    const experiences = [];
    const lines = text.split('\n');
    
    // Look for experience section
    let inExperienceSection = false;
    let currentExp = null;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Detect experience section
      if (/experience|employment|work history/i.test(line)) {
        inExperienceSection = true;
        continue;
      }
      
      // Exit experience section
      if (inExperienceSection && /education|skills|projects|certifications/i.test(line)) {
        inExperienceSection = false;
        if (currentExp) experiences.push(currentExp);
        break;
      }
      
      if (inExperienceSection && line) {
        // Detect job title and company (often contains dates)
        const datePattern = /\d{4}|\d{1,2}\/\d{4}/;
        if (datePattern.test(line)) {
          if (currentExp) experiences.push(currentExp);
          currentExp = { description: line };
        } else if (currentExp && line.length > 10) {
          currentExp.description += ' ' + line;
        }
      }
    }
    
    if (currentExp) experiences.push(currentExp);
    return experiences;
  }

  extractEducation(text) {
    const education = [];
    const degreePatterns = [
      /\b(Ph\.?D\.?|PhD|Doctorate)\b/gi,
      /\b(M\.?S\.?|M\.?Sc\.?|Master'?s?)\b/gi,
      /\b(B\.?S\.?|B\.?Sc\.?|Bachelor'?s?|B\.?Tech\.?|B\.?E\.?)\b/gi,
      /\b(Associate'?s?|A\.?S\.?)\b/gi
    ];
    
    degreePatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        matches.forEach(match => {
          // Try to extract context (university name)
          const index = text.indexOf(match);
          const context = text.substring(index, index + 100);
          education.push({
            degree: match,
            context: context.split('\n')[0]
          });
        });
      }
    });
    
    return education;
  }

  calculateYearsOfExperience(text) {
    const years = text.match(/\b(19|20)\d{2}\b/g);
    if (!years || years.length < 2) return 0;
    
    const sortedYears = years.map(y => parseInt(y)).sort((a, b) => a - b);
    const currentYear = new Date().getFullYear();
    const latestYear = Math.min(sortedYears[sortedYears.length - 1], currentYear);
    const earliestYear = sortedYears[0];
    
    return Math.max(0, latestYear - earliestYear);
  }
}

module.exports = new ResumeParser();