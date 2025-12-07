import "dotenv/config";
import { getOpenAIClient, isOpenAIConfigured } from "@/lib/openai";

/**
 * Analyze sentiment of text using OpenAI
 * @param {string} text - Text to analyze
 * @returns {Promise<Object>} Sentiment analysis result with score (-1 to 1) and label
 */
export async function analyzeSentiment(text) {
  try {
    if (!text || !text.trim()) {
      return {
        score: 0,
        label: "neutral",
        confidence: 0,
      };
    }

    if (!isOpenAIConfigured()) {
      console.warn("OpenAI not configured, using fallback sentiment analysis");
      return fallbackSentimentAnalysis(text);
    }

    const openai = getOpenAIClient();

    const prompt = `Analyze the sentiment of the following text. Respond with ONLY a JSON object in this exact format:
{
  "score": -1.0 to 1.0 (negative to positive),
  "label": "positive", "neutral", or "negative",
  "confidence": 0.0 to 1.0
}

Text: "${text.trim()}"

JSON:`;

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      temperature: 0.1,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 100,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0].message.content.trim();
    let result;

    try {
      result = JSON.parse(content);
    } catch (parseError) {
      // Try to extract JSON from markdown code blocks
      const jsonMatch =
        content.match(/```json\s*([\s\S]*?)\s*```/) ||
        content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[1] || jsonMatch[0]);
      } else {
        throw new Error("Failed to parse JSON response");
      }
    }

    // Validate and normalize result
    const score = Math.max(-1, Math.min(1, parseFloat(result.score) || 0));
    const label =
      result.label ||
      (score > 0.1 ? "positive" : score < -0.1 ? "negative" : "neutral");
    const confidence = Math.max(
      0,
      Math.min(1, parseFloat(result.confidence) || 0.5)
    );

    return {
      score,
      label,
      confidence,
    };
  } catch (error) {
    console.error("Error in sentiment analysis:", error);
    // Fallback to simple analysis
    return fallbackSentimentAnalysis(text);
  }
}

/**
 * Fallback sentiment analysis using keyword matching
 * @param {string} text - Text to analyze
 * @returns {Object} Sentiment result
 */
function fallbackSentimentAnalysis(text) {
  const lowerText = text.toLowerCase();

  // Positive keywords
  const positiveKeywords = [
    "great",
    "excellent",
    "good",
    "thanks",
    "thank you",
    "helpful",
    "solved",
    "resolved",
    "perfect",
    "amazing",
    "wonderful",
    "fantastic",
    "appreciate",
    "satisfied",
    "happy",
    "pleased",
    "love",
    "awesome",
    "brilliant",
    "outstanding",
    "superb",
    "terrific",
  ];

  // Negative keywords
  const negativeKeywords = [
    "bad",
    "terrible",
    "awful",
    "horrible",
    "worst",
    "hate",
    "disappointed",
    "frustrated",
    "angry",
    "upset",
    "annoyed",
    "useless",
    "broken",
    "failed",
    "error",
    "problem",
    "issue",
    "not working",
    "doesn't work",
    "poor",
    "slow",
    "unacceptable",
    "disgusted",
  ];

  let positiveCount = 0;
  let negativeCount = 0;

  positiveKeywords.forEach((keyword) => {
    if (lowerText.includes(keyword)) positiveCount++;
  });

  negativeKeywords.forEach((keyword) => {
    if (lowerText.includes(keyword)) negativeCount++;
  });

  // Calculate score
  const total = positiveCount + negativeCount;
  let score = 0;
  let label = "neutral";

  if (total > 0) {
    score = (positiveCount - negativeCount) / total;
  }

  if (score > 0.2) {
    label = "positive";
  } else if (score < -0.2) {
    label = "negative";
  } else {
    label = "neutral";
  }

  return {
    score: Math.max(-1, Math.min(1, score)),
    label,
    confidence: total > 0 ? 0.6 : 0.3, // Lower confidence for fallback
  };
}

/**
 * Analyze sentiment of multiple texts
 * @param {string[]} texts - Array of texts to analyze
 * @returns {Promise<Object[]>} Array of sentiment results
 */
export async function analyzeSentimentBatch(texts) {
  try {
    const results = await Promise.all(
      texts.map((text) => analyzeSentiment(text))
    );
    return results;
  } catch (error) {
    console.error("Error in batch sentiment analysis:", error);
    return texts.map((text) => fallbackSentimentAnalysis(text));
  }
}

/**
 * Get sentiment-based priority adjustment
 * @param {Object} sentiment - Sentiment analysis result
 * @param {number} currentPriority - Current priority (1-6)
 * @returns {number} Adjusted priority (1-6)
 */
export function adjustPriorityBySentiment(sentiment, currentPriority) {
  if (!sentiment || !sentiment.score) {
    return currentPriority;
  }

  const score = sentiment.score;
  let adjustment = 0;

  // Negative sentiment increases priority
  if (score < -0.5) {
    adjustment = 2; // Very negative -> increase priority significantly
  } else if (score < -0.2) {
    adjustment = 1; // Negative -> increase priority
  } else if (score > 0.5) {
    adjustment = -1; // Very positive -> can decrease priority slightly
  }

  // Apply adjustment, keeping within bounds (1-6)
  const newPriority = Math.max(1, Math.min(6, currentPriority + adjustment));

  return newPriority;
}
