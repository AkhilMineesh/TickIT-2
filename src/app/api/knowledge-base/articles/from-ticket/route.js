import { NextResponse } from 'next/server';
import { createArticle } from '@/services/knowledge-base.service';

/**
 * POST /api/knowledge-base/articles/from-ticket
 * Create a knowledge base article from a resolved ticket
 * This endpoint allows employees (support team members) to create KB articles from tickets
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      // Core fields
      title,
      content,
      summary,
      category = 'General',
      tags = [],
      status = 'published',
      // New schema fields
      problem_summary,
      symptoms,
      error_messages,
      affected_systems,
      os_versions,
      software_versions,
      network_environment,
      user_role,
      device_info,
      troubleshooting,
      root_cause,
      contributing_factors,
      resolution_steps,
      verification_steps,
      conversation_user_issue,
      conversation_support_summary,
      conversation_resolution_path,
      user_confirmation,
      prevention,
      best_practices,
      related_articles,
      related_tickets,
      external_resources,
      priority,
      complexity,
      target_audience,
    } = body;

    // Validation
    if (!title || !content) {
      return NextResponse.json(
        { error: 'Title and content are required' },
        { status: 400 }
      );
    }

    // Generate AI content for missing fields if needed
    let aiGeneratedFields = {};
    
    // If root_cause is missing, generate it from available data
    if (!root_cause && (content || problem_summary || conversation_support_summary)) {
      try {
        const aiPrompt = `Based on the following ticket information, provide a concise root cause analysis (2-3 sentences):

Problem: ${problem_summary || content.substring(0, 300)}
Support Summary: ${conversation_support_summary || 'N/A'}
Resolution: ${resolution_steps ? resolution_steps.join('; ') : 'N/A'}

Provide only the root cause explanation, no additional text.`;

        const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: aiPrompt }],
            max_tokens: 200,
            temperature: 0.7,
          }),
        });

        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          aiGeneratedFields.root_cause = aiData.choices[0]?.message?.content?.trim() || null;
        }
      } catch (aiError) {
        console.warn('AI root cause generation failed:', aiError);
        // Continue without AI-generated root cause
      }
    }

    // Generate contributing factors if missing
    if (!contributing_factors && root_cause) {
      try {
        const aiPrompt = `Based on this root cause: "${root_cause}", list 2-3 contributing factors in a single sentence, comma-separated.`;

        const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: aiPrompt }],
            max_tokens: 100,
            temperature: 0.7,
          }),
        });

        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          aiGeneratedFields.contributing_factors = aiData.choices[0]?.message?.content?.trim() || null;
        }
      } catch (aiError) {
        console.warn('AI contributing factors generation failed:', aiError);
      }
    }

    // Generate prevention measures if missing
    if (!prevention && root_cause) {
      try {
        const aiPrompt = `Based on this root cause: "${root_cause}", provide 3-4 prevention measures in a numbered list format.`;

        const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: aiPrompt }],
            max_tokens: 200,
            temperature: 0.7,
          }),
        });

        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          aiGeneratedFields.prevention = aiData.choices[0]?.message?.content?.trim() || null;
        }
      } catch (aiError) {
        console.warn('AI prevention generation failed:', aiError);
      }
    }

    // Generate best practices if missing
    if (!best_practices && resolution_steps && resolution_steps.length > 0) {
      try {
        const aiPrompt = `Based on these resolution steps: "${resolution_steps.join('; ')}", provide 3-4 best practices in a numbered list format.`;

        const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: aiPrompt }],
            max_tokens: 200,
            temperature: 0.7,
          }),
        });

        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          aiGeneratedFields.best_practices = aiData.choices[0]?.message?.content?.trim() || null;
        }
      } catch (aiError) {
        console.warn('AI best practices generation failed:', aiError);
      }
    }

    // Generate verification steps if missing
    if (!verification_steps && resolution_steps && resolution_steps.length > 0) {
      try {
        const aiPrompt = `Based on these resolution steps: "${resolution_steps.join('; ')}", provide 2-3 verification steps to confirm the issue is resolved. Format as a simple list.`;

        const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: aiPrompt }],
            max_tokens: 150,
            temperature: 0.7,
          }),
        });

        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          // Parse AI response into array
          const verificationText = aiData.choices[0]?.message?.content?.trim() || '';
          const verificationArray = verificationText
            .split(/\n|\d+\./)
            .map((s) => s.trim())
            .filter((s) => s.length > 0);
          aiGeneratedFields.verification_steps = verificationArray.length > 0 ? verificationArray : null;
        }
      } catch (aiError) {
        console.warn('AI verification steps generation failed:', aiError);
      }
    }

    // No permission check - employees can create KB articles from tickets
    const article = await createArticle({
      // Core fields
      title,
      content,
      summary: summary || null,
      category,
      tags: Array.isArray(tags) ? tags : [],
      status,
      // New schema fields
      problem_summary: problem_summary || null,
      symptoms: Array.isArray(symptoms) ? symptoms : null,
      error_messages: error_messages || null,
      affected_systems: Array.isArray(affected_systems) ? affected_systems : null,
      os_versions: Array.isArray(os_versions) ? os_versions : null,
      software_versions: Array.isArray(software_versions) ? software_versions : null,
      network_environment: network_environment || null,
      user_role: user_role || null,
      device_info: device_info || null,
      troubleshooting: troubleshooting || null,
      root_cause: root_cause || aiGeneratedFields.root_cause || null,
      contributing_factors: contributing_factors || aiGeneratedFields.contributing_factors || null,
      resolution_steps: Array.isArray(resolution_steps) ? resolution_steps : null,
      verification_steps: Array.isArray(verification_steps) ? verification_steps : (aiGeneratedFields.verification_steps || null),
      conversation_user_issue: conversation_user_issue || null,
      conversation_support_summary: conversation_support_summary || null,
      conversation_resolution_path: conversation_resolution_path || null,
      user_confirmation: user_confirmation || null,
      prevention: prevention || aiGeneratedFields.prevention || null,
      best_practices: best_practices || aiGeneratedFields.best_practices || null,
      related_articles: Array.isArray(related_articles) ? related_articles : null,
      related_tickets: Array.isArray(related_tickets) ? related_tickets.map(String) : null,
      external_resources: Array.isArray(external_resources) ? external_resources : null,
      priority: priority || null,
      complexity: complexity || null,
      target_audience: target_audience || null,
    });

    return NextResponse.json({
      success: true,
      article,
      message: 'Article created successfully from ticket',
      ai_generated: Object.keys(aiGeneratedFields).length > 0 ? Object.keys(aiGeneratedFields) : null,
    }, { status: 201 });
  } catch (error) {
    console.error('KB articles from-ticket POST error:', error);
    return NextResponse.json(
      { error: 'Failed to create article', details: error.message },
      { status: 500 }
    );
  }
}


