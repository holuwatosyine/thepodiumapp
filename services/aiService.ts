import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ArticleSummary {
  id: number;
  summary: string;
  keyPoints: string[];
  readingTime: number;
  sentiment: 'positive' | 'neutral' | 'negative';
  confidence: number;
  createdAt: string;
}

class AIService {
  private summaryCache: Map<number, ArticleSummary> = new Map();

  async generateSummary(articleId: number, content: string, title: string): Promise<ArticleSummary> {
    // Check cache first
    const cached = this.summaryCache.get(articleId);
    if (cached) {
      return cached;
    }

    try {
      // Clean the content
      const cleanContent = this.cleanText(content);

      // Generate summary using extractive summarization
      const summary = await this.extractiveSummarization(cleanContent, title);
      const keyPoints = this.extractKeyPoints(cleanContent);
      const readingTime = this.calculateReadingTime(summary);
      const sentiment = this.analyzeSentiment(cleanContent);

      const articleSummary: ArticleSummary = {
        id: articleId,
        summary,
        keyPoints,
        readingTime,
        sentiment: sentiment.label,
        confidence: sentiment.confidence,
        createdAt: new Date().toISOString()
      };

      // Cache the summary
      this.summaryCache.set(articleId, articleSummary);
      await this.saveSummaryToStorage(articleId, articleSummary);

      return articleSummary;
    } catch (error) {
      console.error('Error generating summary:', error);
      throw new Error('Failed to generate summary');
    }
  }

  private cleanText(html: string): string {
    // Remove HTML tags
    let text = html.replace(/<[^>]*>/g, ' ');

    // Remove extra whitespace
    text = text.replace(/\s+/g, ' ').trim();

    // Remove common WordPress artifacts
    text = text.replace(/\[.*?\]/g, '');
    text = text.replace(/&[a-zA-Z0-9#]+;/g, ' ');

    return text;
  }

  private async extractiveSummarization(content: string, title: string): Promise<string> {
    const sentences = this.splitIntoSentences(content);

    if (sentences.length <= 3) {
      return sentences.join(' ');
    }

    // Score sentences based on various factors
    const scoredSentences = sentences.map((sentence, index) => {
      let score = 0;

      // Position scoring (first and last sentences often important)
      if (index === 0) score += 2;
      if (index === sentences.length - 1) score += 1;
      if (index < 3) score += 1;

      // Length scoring (prefer medium-length sentences)
      const words = sentence.split(/\s+/).length;
      if (words >= 10 && words <= 30) score += 2;
      if (words < 5) score -= 1;

      // Title similarity
      const titleWords = title.toLowerCase().split(/\s+/);
      const sentenceWords = sentence.toLowerCase().split(/\s+/);
      const commonWords = titleWords.filter(word =>
        sentenceWords.some(sw => sw.includes(word) && word.length > 3)
      );
      score += commonWords.length * 2;

      // Keyword scoring
      const keywords = ['said', 'according', 'reported', 'announced', 'revealed', 'confirmed'];
      const keywordMatches = keywords.filter(kw =>
        sentence.toLowerCase().includes(kw)
      ).length;
      score += keywordMatches;

      // Numeric data (often important)
      const numberMatches = sentence.match(/\d+/g);
      if (numberMatches) score += numberMatches.length * 0.5;

      return { sentence, score, index };
    });

    // Sort by score and select top sentences
    const topSentences = scoredSentences
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.min(3, Math.ceil(sentences.length * 0.3)))
      .sort((a, b) => a.index - b.index)
      .map(item => item.sentence);

    return topSentences.join(' ');
  }

  private extractKeyPoints(content: string): string[] {
    const sentences = this.splitIntoSentences(content);
    const keyPoints: string[] = [];

    // Look for sentences with key indicators
    const indicators = [
      'importantly', 'significant', 'major', 'key', 'main', 'primary',
      'announced', 'revealed', 'confirmed', 'reported', 'according to',
      'result', 'outcome', 'conclusion', 'finding', 'discovery'
    ];

    for (const sentence of sentences) {
      const lowerSentence = sentence.toLowerCase();
      const hasIndicator = indicators.some(indicator =>
        lowerSentence.includes(indicator)
      );

      if (hasIndicator && sentence.length > 20 && sentence.length < 200) {
        keyPoints.push(sentence.trim());
        if (keyPoints.length >= 5) break;
      }
    }

    // If we don't have enough key points, add some well-scoring sentences
    if (keyPoints.length < 3) {
      const additionalSentences = sentences
        .filter(s => s.length > 30 && s.length < 150)
        .slice(0, 3 - keyPoints.length);
      keyPoints.push(...additionalSentences);
    }

    return keyPoints.slice(0, 5);
  }

  private splitIntoSentences(text: string): string[] {
    // Improved sentence splitting for English text
    return text
      .replace(/([.?!])\s*(?=[A-Z])/g, "$1|")
      .split("|")
      .map(s => s.trim())
      .filter(s => s.length > 10);
  }

  private calculateReadingTime(text: string): number {
    const wordsPerMinute = 200;
    const words = text.split(/\s+/).length;
    return Math.ceil(words / wordsPerMinute);
  }

  private analyzeSentiment(text: string): { label: 'positive' | 'neutral' | 'negative', confidence: number } {
    const positiveWords = [
      'good', 'great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'success',
      'achievement', 'progress', 'improvement', 'growth', 'positive', 'benefit',
      'advantage', 'opportunity', 'win', 'victory', 'celebrate', 'happy', 'joy'
    ];

    const negativeWords = [
      'bad', 'terrible', 'awful', 'horrible', 'disaster', 'crisis', 'problem',
      'issue', 'concern', 'worry', 'fear', 'danger', 'risk', 'threat', 'loss',
      'decline', 'decrease', 'fail', 'failure', 'negative', 'sad', 'angry'
    ];

    const words = text.toLowerCase().split(/\s+/);
    let positiveScore = 0;
    let negativeScore = 0;

    words.forEach(word => {
      if (positiveWords.some(pw => word.includes(pw))) positiveScore++;
      if (negativeWords.some(nw => word.includes(nw))) negativeScore++;
    });

    const totalScore = positiveScore + negativeScore;
    if (totalScore === 0) {
      return { label: 'neutral', confidence: 0.5 };
    }

    const positiveRatio = positiveScore / totalScore;
    const confidence = Math.abs(positiveRatio - 0.5) * 2;

    if (positiveRatio > 0.6) {
      return { label: 'positive', confidence };
    } else if (positiveRatio < 0.4) {
      return { label: 'negative', confidence };
    } else {
      return { label: 'neutral', confidence: 0.5 };
    }
  }

  async getSummary(articleId: number): Promise<ArticleSummary | null> {
    // Check memory cache
    const cached = this.summaryCache.get(articleId);
    if (cached) {
      return cached;
    }

    // Check storage
    try {
      const stored = await AsyncStorage.getItem(`summary_${articleId}`);
      if (stored) {
        const summary = JSON.parse(stored);
        // Validate structure
        if (
          typeof summary === 'object' &&
          typeof summary.id === 'number' &&
          typeof summary.summary === 'string'
        ) {
          this.summaryCache.set(articleId, summary);
          return summary;
        }
      }
    } catch (error) {
      console.error('Error loading summary from storage:', error);
    }

    return null;
  }

  private async saveSummaryToStorage(articleId: number, summary: ArticleSummary): Promise<void> {
    try {
      await AsyncStorage.setItem(`summary_${articleId}`, JSON.stringify(summary));
    } catch (error) {
      console.error('Error saving summary to storage:', error);
    }
  }

  async clearSummaryCache(): Promise<void> {
    this.summaryCache.clear();

    try {
      const keys = await AsyncStorage.getAllKeys();
      const summaryKeys = keys.filter(key => key.startsWith('summary_'));
      await AsyncStorage.multiRemove(summaryKeys);
    } catch (error) {
      console.error('Error clearing summary cache:', error);
    }
  }

  // Future: Add integration with actual AI services like OpenAI, Gemini, etc.
  async generateAdvancedSummary(content: string, apiKey?: string): Promise<string> {
    // Placeholder for future AI integration
    // This would call external AI services like OpenAI GPT, Google Gemini, etc.
    throw new Error('Advanced AI summary not implemented yet');
  }
}

export const aiService = new AIService();