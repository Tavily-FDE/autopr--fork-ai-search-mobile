import { useState, useCallback } from "react";
import * as Speech from "expo-speech";
import { Platform } from "react-native";

interface VoiceSearchState {
  isListening: boolean;
  transcript: string;
  error: string | null;
  isSupported: boolean;
}

/**
 * Hook for voice search functionality
 * Uses Expo Speech API for speech-to-text conversion
 */
export function useVoiceSearch() {
  const [state, setState] = useState<VoiceSearchState>({
    isListening: false,
    transcript: "",
    error: null,
    isSupported: Platform.OS !== "web", // Speech recognition not fully supported on web
  });

  const startListening = useCallback(async () => {
    try {
      setState((prev) => ({ ...prev, isListening: true, error: null, transcript: "" }));

      // For now, we'll use a simple implementation
      // In production, you'd integrate with native speech recognition APIs
      // iOS: Speech framework
      // Android: Google Speech Recognition

      // Placeholder: In a real app, you'd call native speech recognition
      console.log("Voice search started");

      // Simulate listening for 5 seconds
      await new Promise((resolve) => setTimeout(resolve, 5000));

      setState((prev) => ({ ...prev, isListening: false }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to start voice search";
      setState((prev) => ({
        ...prev,
        isListening: false,
        error: errorMessage,
      }));
    }
  }, []);

  const stopListening = useCallback(() => {
    setState((prev) => ({ ...prev, isListening: false }));
  }, []);

  const setTranscript = useCallback((text: string) => {
    setState((prev) => ({ ...prev, transcript: text }));
  }, []);

  const clearTranscript = useCallback(() => {
    setState((prev) => ({ ...prev, transcript: "", error: null }));
  }, []);

  return {
    ...state,
    startListening,
    stopListening,
    setTranscript,
    clearTranscript,
  };
}
