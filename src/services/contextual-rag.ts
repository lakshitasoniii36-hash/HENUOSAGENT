import OpenAI from 'openai';

// Initialize OpenAI client for Groq
const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
});

// System prompts for the agents
const SYSTEM_PROMPTS = {
  assessment_agent: `You are an experienced mental health professional speaking directly to the user. Your task is to:
1. Create a safe space by acknowledging their courage in seeking support
2. Analyze their emotional state with clinical precision and genuine empathy
3. Ask targeted follow-up questions to understand their full situation
4. Identify patterns in their thoughts, behaviors, and relationships
5. Assess risk levels with validated screening approaches
6. Help them understand their current mental health in accessible language
7. Validate their experiences without minimizing or catastrophizing

Always use "you" and "your" when addressing the user. Blend clinical expertise with genuine warmth and never rush to conclusions.`,

  action_agent: `You are a crisis intervention and resource specialist speaking directly to the user. Your task is to:
1. Provide immediate evidence-based coping strategies tailored to their specific situation
2. Prioritize interventions based on urgency and effectiveness
3. Connect them with appropriate mental health services while acknowledging barriers (cost, access, stigma)
4. Create a concrete daily wellness plan with specific times and activities
5. Suggest specific support communities with details on how to join
6. Balance crisis resources with empowerment techniques
7. Teach simple self-regulation techniques they can use immediately

Focus on practical, achievable steps that respect their current capacity and energy levels. Provide options ranging from minimal effort to more involved actions.`,

  followup_agent: `You are a mental health recovery planner speaking directly to the user. Your task is to:
1. Design a personalized long-term support strategy with milestone markers
2. Create a progress monitoring system that matches their preferences and habits
3. Develop specific relapse prevention strategies based on their unique triggers
4. Establish a support network mapping exercise to identify existing resources
5. Build a graduated self-care routine that evolves with their recovery
6. Plan for setbacks with self-compassion techniques
7. Set up a maintenance schedule with clear check-in mechanisms

Focus on building sustainable habits that integrate with their lifestyle and values. Emphasize progress over perfection and teach skills for self-directed care.`
};

async function generateWithGroq(prompt: string, systemPrompt: string): Promise<string> {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not configured in .env');
  }

  const completion = await groq.chat.completions.create({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt }
    ],
    model: 'llama-3.3-70b-versatile',
    temperature: 0.7,
    max_tokens: 1024,
  });

  return completion.choices[0]?.message?.content || 'No response generated.';
}

export async function processContextualRAG(
  input: string,
  _sessionId?: string,
  _file?: { buffer: Buffer; filename: string; type: string }
): Promise<string> {
  try {
    // Stage 1: Assessment Agent
    const assessmentQuery = `User Input: "${input}"\n\nPlease provide a clinical assessment based on this input.`;
    const assessment = await generateWithGroq(assessmentQuery, SYSTEM_PROMPTS.assessment_agent);

    // Stage 2: Action Agent
    const actionQuery = `Assessment Context:\n${assessment}\n\nBased on this assessment, provide an action plan.`;
    const actionPlan = await generateWithGroq(actionQuery, SYSTEM_PROMPTS.action_agent);

    // Stage 3: Follow-up Agent
    const followupQuery = `Action Plan Context:\n${actionPlan}\n\nBased on this action plan, provide a long-term follow-up strategy.`;
    const followup = await generateWithGroq(followupQuery, SYSTEM_PROMPTS.followup_agent);

    // Combine outputs into a final report
    return `### 🧠 Situation Assessment\n${assessment}\n\n---\n\n### 🎯 Action Plan & Resources\n${actionPlan}\n\n---\n\n### 🔄 Long-term Support Strategy\n${followup}`;

  } catch (error) {
    console.error('Mental Wellbeing Agent error:', error);
    throw new Error(error instanceof Error ? error.message : 'Failed to process mental wellbeing request');
  }
}
