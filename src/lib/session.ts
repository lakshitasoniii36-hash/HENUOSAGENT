import { supabase } from './supabase';
import { v4 as uuidv4 } from 'uuid';

export interface SessionData {
  sessionId: string;
  agentType: string;
}

export async function getOrCreateSession(agentType: string, providedSessionId?: string): Promise<string> {
  let sessionId = providedSessionId;
  
  if (!sessionId) {
    sessionId = uuidv4();
  }

  // Check if session exists
  const { data: existing } = await supabase
    .from('user_sessions')
    .select('id')
    .eq('session_id', sessionId)
    .eq('agent_type', agentType)
    .single();

  if (!existing) {
    // Create new session
    await supabase
      .from('user_sessions')
      .insert({
        session_id: sessionId,
        agent_type: agentType,
      });
  } else {
    // Update last accessed
    await supabase
      .from('user_sessions')
      .update({ updated_at: new Date().toISOString() })
      .eq('session_id', sessionId)
      .eq('agent_type', agentType);
  }

  return sessionId;
}

export async function getMemory(sessionId: string, agentType: string, key: string): Promise<any | null> {
  const { data } = await supabase
    .from('agent_memory')
    .select('value')
    .eq('session_id', sessionId)
    .eq('agent_type', agentType)
    .eq('key', key)
    .single();

  return data?.value || null;
}

export async function setMemory(sessionId: string, agentType: string, key: string, value: any): Promise<void> {
  await supabase
    .from('agent_memory')
    .upsert({
      session_id: sessionId,
      agent_type: agentType,
      key,
      value,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'session_id,agent_type,key',
    });
}

export async function getAllMemory(sessionId: string, agentType: string): Promise<Record<string, any>> {
  const { data } = await supabase
    .from('agent_memory')
    .select('key, value')
    .eq('session_id', sessionId)
    .eq('agent_type', agentType);

  const memory: Record<string, any> = {};
  data?.forEach((item) => {
    memory[item.key] = item.value;
  });

  return memory;
}

