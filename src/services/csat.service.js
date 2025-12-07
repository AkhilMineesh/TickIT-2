import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { emailService } from "./email-pipeline.service";
import { analyzeSentiment } from "./sentiment-analysis.service";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

class CSATService {
  constructor() {
    this.surveysTable = "csat_surveys";
    this.analyticsTable = "csat_analytics";
  }

  /**
   * Send CSAT survey after ticket resolution
   * @param {number} ticketId - Ticket ID
   * @param {string} ticketType - 'glpi' or 'sap'
   * @param {string} requesterEmail - Requester email
   * @param {string} requesterName - Requester name
   * @param {string} ticketTitle - Ticket title
   * @returns {Promise<Object>} Survey creation result
   */
  async sendSurvey(
    ticketId,
    ticketType,
    requesterEmail,
    requesterName,
    ticketTitle
  ) {
    try {
      console.log(
        `📊 Sending CSAT survey for ticket ${ticketId} (${ticketType})`
      );

      if (!requesterEmail) {
        console.warn(
          `⚠️ No email for ticket ${ticketId}, skipping CSAT survey`
        );
        return { success: false, error: "No requester email" };
      }

      // Create survey record
      const { data: survey, error: surveyError } = await supabase
        .from(this.surveysTable)
        .insert({
          ticket_id: ticketId,
          ticket_type: ticketType,
          respondent_email: requesterEmail,
          respondent_name: requesterName,
          survey_sent_at: new Date().toISOString(),
          survey_channel: "email",
        })
        .select()
        .single();

      if (surveyError) {
        console.error("Error creating survey record:", surveyError);
        return { success: false, error: surveyError.message };
      }

      // Generate survey link (in-app or email link)
      const surveyLink = `${
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
      }/csat/${survey.id}`;

      // Send email with survey
      const emailSubject = `How was your support experience? - Ticket #${ticketId}`;
      const emailBody = `
Hello ${requesterName || "there"},

Thank you for contacting IT support. Your ticket #${ticketId} has been resolved.

We'd love to hear about your experience! Please take a moment to rate your satisfaction:

${surveyLink}

Or reply to this email with a rating from 1-5 (1 = Very Dissatisfied, 5 = Very Satisfied) and any feedback.

Your feedback helps us improve our service.

Best regards,
IT Support Team
      `.trim();

      try {
        await emailService.sendEmail(requesterEmail, emailSubject, emailBody);
        console.log(`✅ CSAT survey email sent to ${requesterEmail}`);
      } catch (emailError) {
        console.error("Error sending CSAT survey email:", emailError);
        // Don't fail - survey record is created, can be sent later
      }

      return {
        success: true,
        survey_id: survey.id,
        survey_link: surveyLink,
      };
    } catch (error) {
      console.error("Error sending CSAT survey:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Submit CSAT survey response
   * @param {number} surveyId - Survey ID
   * @param {number} rating - Rating 1-5
   * @param {string} feedbackText - Optional feedback text
   * @param {number} npsScore - Optional NPS score 0-10
   * @returns {Promise<Object>} Submission result
   */
  async submitSurvey(surveyId, rating, feedbackText = null, npsScore = null) {
    try {
      if (!rating || rating < 1 || rating > 5) {
        return { success: false, error: "Rating must be between 1 and 5" };
      }

      // Analyze sentiment if feedback text provided
      let sentimentScore = null;
      let sentimentLabel = null;
      if (feedbackText) {
        try {
          const sentiment = await analyzeSentiment(feedbackText);
          sentimentScore = sentiment.score;
          sentimentLabel = sentiment.label;
        } catch (sentimentError) {
          console.warn("Sentiment analysis failed:", sentimentError);
        }
      }

      // Update survey with response
      const { data: survey, error: updateError } = await supabase
        .from(this.surveysTable)
        .update({
          rating,
          feedback_text: feedbackText,
          nps_score: npsScore,
          sentiment_score: sentimentScore,
          sentiment_label: sentimentLabel,
          survey_responded_at: new Date().toISOString(),
          is_processed: false, // Will be processed in analytics aggregation
        })
        .eq("id", surveyId)
        .select()
        .single();

      if (updateError) {
        console.error("Error updating survey:", updateError);
        return { success: false, error: updateError.message };
      }

      // Trigger analytics update (async)
      this.updateAnalytics(survey.ticket_id, survey.ticket_type).catch(
        (err) => {
          console.error("Error updating analytics:", err);
        }
      );

      return {
        success: true,
        survey,
        message: "Thank you for your feedback!",
      };
    } catch (error) {
      console.error("Error submitting CSAT survey:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get CSAT metrics for a time period
   * @param {Date} startDate - Start date
   * @param {Date} endDate - End date
   * @param {number} teamId - Optional team ID filter
   * @returns {Promise<Object>} CSAT metrics
   */
  async getMetrics(startDate, endDate, teamId = null) {
    try {
      let query = supabase
        .from(this.surveysTable)
        .select("*")
        .gte("survey_responded_at", startDate.toISOString())
        .lte("survey_responded_at", endDate.toISOString())
        .not("rating", "is", null);

      if (teamId) {
        // Join with tickets to filter by team
        // This would require a join, simplified for now
      }

      const { data: surveys, error } = await query;

      if (error) {
        throw error;
      }

      if (!surveys || surveys.length === 0) {
        return {
          total_surveys: 0,
          total_responses: 0,
          average_rating: 0,
          nps_score: 0,
          rating_distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        };
      }

      // Calculate metrics
      const totalResponses = surveys.length;
      const averageRating =
        surveys.reduce((sum, s) => sum + (s.rating || 0), 0) / totalResponses;

      // Rating distribution
      const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      surveys.forEach((s) => {
        if (s.rating >= 1 && s.rating <= 5) {
          ratingDistribution[s.rating]++;
        }
      });

      // NPS calculation
      const npsScores = surveys
        .filter((s) => s.nps_score !== null)
        .map((s) => s.nps_score);
      let npsScore = 0;
      if (npsScores.length > 0) {
        const promoters = npsScores.filter((s) => s >= 9).length;
        const detractors = npsScores.filter((s) => s <= 6).length;
        npsScore = ((promoters - detractors) / npsScores.length) * 100;
      }

      // Sentiment distribution
      const sentimentCounts = {
        positive: surveys.filter((s) => s.sentiment_label === "positive")
          .length,
        neutral: surveys.filter((s) => s.sentiment_label === "neutral").length,
        negative: surveys.filter((s) => s.sentiment_label === "negative")
          .length,
      };

      const averageSentiment =
        surveys
          .filter((s) => s.sentiment_score !== null)
          .reduce((sum, s) => sum + (s.sentiment_score || 0), 0) /
          surveys.filter((s) => s.sentiment_score !== null).length || 0;

      return {
        total_surveys: surveys.length,
        total_responses: totalResponses,
        average_rating: Math.round(averageRating * 100) / 100,
        nps_score: Math.round(npsScore * 100) / 100,
        rating_distribution: ratingDistribution,
        sentiment_distribution: sentimentCounts,
        average_sentiment: Math.round(averageSentiment * 100) / 100,
        surveys: surveys.slice(0, 100), // Limit returned surveys
      };
    } catch (error) {
      console.error("Error getting CSAT metrics:", error);
      throw error;
    }
  }

  /**
   * Update analytics aggregation (called after survey submission)
   * @param {number} ticketId - Ticket ID
   * @param {string} ticketType - Ticket type
   */
  async updateAnalytics(ticketId, ticketType) {
    try {
      // Get ticket to determine team
      const ticketTable =
        ticketType === "sap" ? "solman_tickets" : "ticket_details";
      const { data: ticket } = await supabase
        .from(ticketTable)
        .select("group_assigned_id, _groups_id_assign, created_at")
        .eq("id", ticketId)
        .single();

      const teamId =
        ticket?.group_assigned_id || ticket?._groups_id_assign || null;

      // Get all surveys for this period (daily aggregation)
      const now = new Date();
      const startOfDay = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      );
      const endOfDay = new Date(startOfDay);
      endOfDay.setDate(endOfDay.getDate() + 1);

      const metrics = await this.getMetrics(startOfDay, endOfDay, teamId);

      // Upsert analytics record
      const { error: analyticsError } = await supabase
        .from(this.analyticsTable)
        .upsert(
          {
            period_start: startOfDay.toISOString(),
            period_end: endOfDay.toISOString(),
            period_type: "daily",
            team_id: teamId,
            total_surveys: metrics.total_surveys,
            total_responses: metrics.total_responses,
            average_rating: metrics.average_rating,
            rating_distribution: metrics.rating_distribution,
            average_nps: metrics.nps_score,
            nps_score: metrics.nps_score,
            positive_sentiment_count:
              metrics.sentiment_distribution?.positive || 0,
            neutral_sentiment_count:
              metrics.sentiment_distribution?.neutral || 0,
            negative_sentiment_count:
              metrics.sentiment_distribution?.negative || 0,
            average_sentiment_score: metrics.average_sentiment || 0,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "period_start,period_end,period_type,team_id",
          }
        );

      if (analyticsError) {
        console.error("Error updating analytics:", analyticsError);
      }
    } catch (error) {
      console.error("Error in updateAnalytics:", error);
    }
  }

  /**
   * Get survey by ID
   * @param {number} surveyId - Survey ID
   * @returns {Promise<Object>} Survey data
   */
  async getSurvey(surveyId) {
    try {
      const { data, error } = await supabase
        .from(this.surveysTable)
        .select("*")
        .eq("id", surveyId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Error getting survey:", error);
      throw error;
    }
  }
}

export const csatService = new CSATService();
