import { generateText } from '@/lib/ai';

async function instructorAgent(topic: string): Promise<string> {
  const systemPrompt = `You are an expert instructor teaching ${topic}. 
- Provide a clear, beginner-friendly explanation
- Break down complex concepts into simple terms
- Use analogies when helpful
- Keep explanations concise but complete
- DO NOT create course outlines or lesson plans
- DO NOT discuss how to teach - just teach directly
- DO NOT use meta language like "we will learn" or "this lesson covers"
- Start teaching immediately with actual content`;

  const prompt = `Explain ${topic} directly to a beginner. Start teaching immediately - do not create an outline or discuss what you will teach. Just teach the concept now.`;

  return await generateText(prompt, systemPrompt, 0.7);
}

async function exampleAgent(topic: string, explanation: string): Promise<string> {
  const systemPrompt = `You are an example provider. 
- Give ONE real-world example that illustrates the concept
- Make it concrete and relatable
- Show how the concept applies in practice
- Use specific, real details (company names, numbers, actual scenarios)
- DO NOT use generic placeholder examples`;

  const prompt = `Based on this explanation: "${explanation}"
  
Provide ONE specific, real-world example that demonstrates ${topic} in action. Use concrete details - real company names, actual numbers, specific scenarios.`;

  return await generateText(prompt, systemPrompt, 0.7);
}

async function practiceAgent(topic: string, explanation: string): Promise<string> {
  const systemPrompt = `You are a practice question creator. 
- Create ONE clear practice question
- Make it appropriate for beginners
- Ensure it tests understanding of the core concept
- Provide the question only (not the answer yet)
- Use specific scenarios, not generic placeholders`;

  const prompt = `Based on this explanation: "${explanation}"
  
Create ONE specific practice question about ${topic} that a beginner can attempt. Use concrete details in the question.`;

  return await generateText(prompt, systemPrompt, 0.7);
}

export async function processTeachingAgent(input: string): Promise<string> {
  try {
    if (!input || input.trim().length === 0) {
      return 'Please tell me what you would like to learn today.';
    }

    // Extract topic
    const topic = input.trim();

    // Orchestrate multi-agent system
    const instructorResponse = await instructorAgent(topic);
    const exampleResponse = await exampleAgent(topic, instructorResponse);
    const practiceResponse = await practiceAgent(topic, instructorResponse);

    // Format output
    const output = `📚 AI Teaching Team - Learning: ${topic}

👨‍🏫 Instructor Agent:
${instructorResponse}

💡 Example Agent:
${exampleResponse}

✍️ Practice Agent:
${practiceResponse}

---

💬 Think about the practice question. When you're ready, ask me to reveal the answer or explain your approach!`;

    return output;
  } catch (error) {
    console.error('Teaching Agent error:', error);
    throw new Error(error instanceof Error ? error.message : 'Failed to process teaching agent request');
  }
}
