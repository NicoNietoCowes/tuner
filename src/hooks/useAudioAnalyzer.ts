import { useState, useEffect, useRef, useCallback } from 'react';
import { detectPitch } from '../utils/pitchDetection';

interface AudioAnalyzerState {
  isListening: boolean;
  frequency: number | null;
  error: string | null;
  hasPermission: boolean | null;
}

interface UseAudioAnalyzerReturn extends AudioAnalyzerState {
  startListening: () => Promise<void>;
  stopListening: () => void;
}

export function useAudioAnalyzer(): UseAudioAnalyzerReturn {
  const [state, setState] = useState<AudioAnalyzerState>({
    isListening: false,
    frequency: null,
    error: null,
    hasPermission: null,
  });

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const dataArrayRef = useRef<Float32Array | null>(null);

  const analyze = useCallback(() => {
    if (!analyserRef.current || !dataArrayRef.current || !audioContextRef.current) {
      return;
    }

    analyserRef.current.getFloatTimeDomainData(dataArrayRef.current);

    const frequency = detectPitch(
      dataArrayRef.current,
      audioContextRef.current.sampleRate
    );

    setState(prev => ({
      ...prev,
      frequency,
    }));

    animationFrameRef.current = requestAnimationFrame(analyze);
  }, []);

  const startListening = useCallback(async () => {
    try {
      // Solicitar permiso del micrófono
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      mediaStreamRef.current = stream;

      // Crear contexto de audio
      const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      audioContextRef.current = audioContext;

      // Crear analizador
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 4096;
      analyserRef.current = analyser;

      // Crear buffer para datos
      dataArrayRef.current = new Float32Array(analyser.fftSize);

      // Conectar micrófono al analizador
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      setState(prev => ({
        ...prev,
        isListening: true,
        hasPermission: true,
        error: null,
      }));

      // Iniciar análisis
      analyze();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al acceder al micrófono';

      setState(prev => ({
        ...prev,
        isListening: false,
        hasPermission: false,
        error: errorMessage,
      }));
    }
  }, [analyze]);

  const stopListening = useCallback(() => {
    // Detener animación
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    // Detener stream de audio
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }

    // Cerrar contexto de audio
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    analyserRef.current = null;
    dataArrayRef.current = null;

    setState(prev => ({
      ...prev,
      isListening: false,
      frequency: null,
    }));
  }, []);

  // Cleanup al desmontar
  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return {
    ...state,
    startListening,
    stopListening,
  };
}
