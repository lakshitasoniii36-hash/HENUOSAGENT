import OpenAI from 'openai';

const groq = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: 'https://api.groq.com/openai/v1',
});

export async function generateText(
    prompt: string,
    systemPrompt?: string,
    temperature: number = 0.7
): Promise<string> {
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [];

    if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
    }

    messages.push({ role: 'user', content: prompt });

    try {
        const response = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages,
            temperature,
        });

        return response.choices[0]?.message?.content || '';
    } catch (error) {
        console.error('Groq API error:', error);
        throw new Error(`Failed to generate text using Groq API: ${error instanceof Error ? error.message : String(error)}`);
    }
}

export { groq };
