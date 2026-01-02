import { getOrCreateSession, setMemory, getAllMemory } from '@/lib/session';
import { generateText } from '@/lib/ai';

interface TravelPreferences {
  destination?: string;
  budget?: number;
  currency?: string;
  duration?: number;
  preferences?: string[];
  startDate?: string;
}

export async function processTravelAgent(
  input: string,
  sessionId?: string
): Promise<string> {
  try {
    if (!input || input.trim().length === 0) {
      return 'Please tell me where you would like to travel, or ask about your travel plans.';
    }

    // Get or create session
    const actualSessionId = await getOrCreateSession('travel-agent', sessionId);

    // Load existing memory
    const memory = await getAllMemory(actualSessionId, 'travel-agent');
    const preferences: TravelPreferences = {
      destination: memory.destination,
      budget: memory.budget,
      currency: memory.currency || 'USD',
      duration: memory.duration,
      preferences: memory.preferences || [],
      startDate: memory.startDate,
    };

    // Extract information from input
    const lowerInput = input.toLowerCase();

    // Update destination
    if (lowerInput.includes('travel to') || lowerInput.includes('visit') || lowerInput.includes('go to')) {
      const destinationMatch = input.match(/(?:travel to|visit|go to)\s+([^,\.]+)/i);
      if (destinationMatch) {
        preferences.destination = destinationMatch[1].trim();
        await setMemory(actualSessionId, 'travel-agent', 'destination', preferences.destination);
      }
    }

    // Update budget
    const budgetMatch = input.match(/(?:budget|spend|cost)\s*(?:of|is|:)?\s*\$?([\d,]+)/i);
    if (budgetMatch) {
      const budget = parseInt(budgetMatch[1].replace(/,/g, ''));
      if (!isNaN(budget)) {
        preferences.budget = budget;
        await setMemory(actualSessionId, 'travel-agent', 'budget', budget);
      }
    }

    // Update currency
    const currencyMatch = input.match(/\$|USD|EUR|GBP|JPY|INR|CAD|AUD/i);
    if (currencyMatch) {
      const currencyMap: Record<string, string> = {
        '$': 'USD',
        'usd': 'USD',
        'eur': 'EUR',
        'gbp': 'GBP',
        'jpy': 'JPY',
        'inr': 'INR',
        'cad': 'CAD',
        'aud': 'AUD',
      };
      const currency = currencyMap[currencyMatch[0].toLowerCase()] || 'USD';
      if (preferences.currency && preferences.currency !== currency) {
        // Don't change currency if already set
      } else {
        preferences.currency = currency;
        await setMemory(actualSessionId, 'travel-agent', 'currency', currency);
      }
    }

    // Update duration
    const durationMatch = input.match(/(\d+)\s*(?:days?|nights?)/i);
    if (durationMatch) {
      const duration = parseInt(durationMatch[1]);
      if (!isNaN(duration)) {
        preferences.duration = duration;
        await setMemory(actualSessionId, 'travel-agent', 'duration', duration);
      }
    }

    // Build context from memory
    const memoryContext = [];
    if (preferences.destination) {
      memoryContext.push(`Destination: ${preferences.destination}`);
    }
    if (preferences.budget) {
      memoryContext.push(`Budget: ${preferences.currency} ${preferences.budget.toLocaleString()}`);
    }
    if (preferences.duration) {
      memoryContext.push(`Duration: ${preferences.duration} days`);
    }
    if (preferences.preferences && preferences.preferences.length > 0) {
      memoryContext.push(`Preferences: ${preferences.preferences.join(', ')}`);
    }

    const systemPrompt = `You are a helpful travel agent with memory of the user's preferences. 
CRITICAL RULES:
- Always restate remembered preferences (destination, budget, currency, duration) at the start
- NEVER change the currency or budget once set - use the exact same values
- Provide specific recommendations with actual place names, restaurant names, and activity names
- DO NOT use generic phrases like "top landmarks", "popular attractions", "famous restaurants"
- DO NOT use placeholder names - use real, specific places
- Create detailed day-by-day itineraries with specific times and locations
- If budget is set, ensure recommendations fit within it and mention specific costs
- Update itinerary based on follow-up questions
- Be concrete and specific in all recommendations`;

    const prompt = `User's remembered preferences:
${memoryContext.length > 0 ? memoryContext.join('\n') : 'No preferences set yet'}

User's current request: ${input}

Provide a personalized travel plan. If preferences are remembered, restate them and build upon them. If this is a new request, extract and save the information.`;

    const response = await generateText(prompt, systemPrompt, 0.7);

    // Ensure we mention remembered preferences
    let finalResponse = response;

    if (memoryContext.length > 0 && !response.includes(preferences.destination || '')) {
      finalResponse = `Based on your preferences:\n${memoryContext.join('\n')}\n\n${response}`;
    }

    return finalResponse;
  } catch (error) {
    console.error('Travel Agent error:', error);
    throw new Error(error instanceof Error ? error.message : 'Failed to process travel agent request');
  }
}
