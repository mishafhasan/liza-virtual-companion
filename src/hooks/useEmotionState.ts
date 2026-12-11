import { useState, useCallback, useRef } from 'react';
import type { EmotionType, EmotionState } from '@/types';
import { DEFAULT_EMOTION_STATE } from '@/constants';
import { 
  analyzeEmotion, 
  mapUserMoodToLizaEmotion, 
  smoothEmotionTransition 
} from '@/lib/emotionAnalyzer';

interface UseEmotionStateReturn {
  emotionState: EmotionState;
  processUserInput: (text: string) => EmotionState;
  resetEmotionState: () => void;
  getEmotionalContext: () => { userMood: EmotionType; lizaEmotion: EmotionType; intensity: number };
}

const MAX_HISTORY_LENGTH = 10;

export const useEmotionState = (): UseEmotionStateReturn => {
  const [emotionState, setEmotionState] = useState<EmotionState>(DEFAULT_EMOTION_STATE);
  const latestState = useRef(DEFAULT_EMOTION_STATE);
  
  const lastAnalyzedTextRef = useRef<string>('');

  const processUserInput = useCallback((text: string) => {
    if (!text || text.length < 3 || text === lastAnalyzedTextRef.current) {
      return latestState.current;
    }
    
    lastAnalyzedTextRef.current = text;

    const previous = latestState.current;
    const analysis = analyzeEmotion(text, previous.userMood);
      
    const userMood = smoothEmotionTransition(previous.userMood, analysis.detectedEmotion, previous.emotionHistory);
    if (analysis.confidence < 0.35 && userMood === previous.userMood) return previous;

    const next = {
      userMood,
      lizaEmotion: mapUserMoodToLizaEmotion(userMood),
      confidence: analysis.confidence,
      intensity: analysis.intensity,
      emotionHistory: [...previous.emotionHistory, userMood].slice(-MAX_HISTORY_LENGTH),
      lastUpdated: Date.now(),
    };
    latestState.current = next;
    setEmotionState(next);
    return next;
  }, []);

  const resetEmotionState = useCallback(() => {
    latestState.current = DEFAULT_EMOTION_STATE;
    setEmotionState(DEFAULT_EMOTION_STATE);
    lastAnalyzedTextRef.current = '';
  }, []);

  const getEmotionalContext = useCallback(() => {
    return {
      userMood: latestState.current.userMood,
      lizaEmotion: latestState.current.lizaEmotion,
      intensity: latestState.current.intensity,
    };
  }, []);

  return {
    emotionState,
    processUserInput,
    resetEmotionState,
    getEmotionalContext
  };
};
