/**
 * Detecta el pitch (frecuencia fundamental) usando autocorrelación
 * Este algoritmo es efectivo para instrumentos musicales
 */

const MIN_FREQUENCY = 60;  // ~B1, límite inferior
const MAX_FREQUENCY = 1500; // ~G6, límite superior

/**
 * Detecta la frecuencia fundamental de una señal de audio
 * usando el algoritmo de autocorrelación
 */
export function detectPitch(
  buffer: Float32Array,
  sampleRate: number
): number | null {
  // Calcular el RMS (Root Mean Square) para verificar si hay señal
  const rms = calculateRMS(buffer);

  // Si el volumen es muy bajo, no hay señal útil
  if (rms < 0.01) {
    return null;
  }

  // Aplicar autocorrelación
  const correlation = autocorrelate(buffer, sampleRate);

  if (correlation === -1) {
    return null;
  }

  return correlation;
}

/**
 * Calcula el RMS (Root Mean Square) de la señal
 */
function calculateRMS(buffer: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    sum += buffer[i] * buffer[i];
  }
  return Math.sqrt(sum / buffer.length);
}

/**
 * Implementación del algoritmo de autocorrelación
 * Basado en el método de detección de pitch de McLeod
 */
function autocorrelate(buffer: Float32Array, sampleRate: number): number {
  const SIZE = buffer.length;
  const MAX_SAMPLES = Math.floor(sampleRate / MIN_FREQUENCY);
  const MIN_SAMPLES = Math.floor(sampleRate / MAX_FREQUENCY);

  // Encontrar el primer cruce por cero positivo para evitar detectar el offset DC
  let startIndex = 0;
  for (let i = 0; i < SIZE / 2; i++) {
    if (buffer[i] < 0 && buffer[i + 1] >= 0) {
      startIndex = i + 1;
      break;
    }
  }

  // Calcular la autocorrelación
  let bestCorrelation = 0;
  let bestOffset = -1;

  for (let offset = MIN_SAMPLES; offset < MAX_SAMPLES && offset < SIZE / 2; offset++) {
    let correlation = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = startIndex; i < SIZE / 2; i++) {
      const val1 = buffer[i];
      const val2 = buffer[i + offset];
      correlation += val1 * val2;
      norm1 += val1 * val1;
      norm2 += val2 * val2;
    }

    // Normalizar la correlación
    const normalizedCorrelation = correlation / Math.sqrt(norm1 * norm2);

    if (normalizedCorrelation > bestCorrelation) {
      bestCorrelation = normalizedCorrelation;
      bestOffset = offset;
    }
  }

  // Si la correlación no es lo suficientemente fuerte, no tenemos un pitch confiable
  if (bestCorrelation < 0.9 || bestOffset === -1) {
    return -1;
  }

  // Interpolación parabólica para mayor precisión
  const prevCorrelation = calculateCorrelationAtOffset(buffer, bestOffset - 1, startIndex);
  const nextCorrelation = calculateCorrelationAtOffset(buffer, bestOffset + 1, startIndex);

  const shift = (prevCorrelation - nextCorrelation) /
    (2 * (prevCorrelation - 2 * bestCorrelation + nextCorrelation));

  const refinedOffset = bestOffset + (isFinite(shift) ? shift : 0);

  return sampleRate / refinedOffset;
}

/**
 * Calcula la correlación normalizada en un offset específico
 */
function calculateCorrelationAtOffset(
  buffer: Float32Array,
  offset: number,
  startIndex: number
): number {
  const SIZE = buffer.length;
  let correlation = 0;
  let norm1 = 0;
  let norm2 = 0;

  for (let i = startIndex; i < SIZE / 2; i++) {
    const val1 = buffer[i];
    const val2 = buffer[i + offset];
    correlation += val1 * val2;
    norm1 += val1 * val1;
    norm2 += val2 * val2;
  }

  return correlation / Math.sqrt(norm1 * norm2);
}
