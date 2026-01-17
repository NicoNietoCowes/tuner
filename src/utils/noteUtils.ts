// Notas musicales y sus frecuencias
const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

export interface NoteInfo {
  note: string;
  octave: number;
  frequency: number;
  cents: number; // Diferencia en cents (-50 a +50)
}

/**
 * Convierte una frecuencia a la nota musical más cercana
 * @param frequency Frecuencia en Hz
 * @param a4Frequency Frecuencia de referencia para A4 (default 440Hz)
 * @param useFlats Usar bemoles en lugar de sostenidos
 */
export function frequencyToNote(
  frequency: number,
  a4Frequency: number = 440,
  useFlats: boolean = false
): NoteInfo | null {
  if (frequency <= 0 || !isFinite(frequency)) {
    return null;
  }

  // Calcular el número de semitonos desde A4
  const semitonesFromA4 = 12 * Math.log2(frequency / a4Frequency);

  // Redondear al semitono más cercano
  const roundedSemitones = Math.round(semitonesFromA4);

  // Calcular la diferencia en cents (1 semitono = 100 cents)
  const cents = Math.round((semitonesFromA4 - roundedSemitones) * 100);

  // A4 es el índice 9 en la escala (0-indexed), octava 4
  // Calcular el índice de la nota (0-11)
  const noteIndex = ((roundedSemitones % 12) + 12 + 9) % 12;

  // Calcular la octava
  const octave = 4 + Math.floor((roundedSemitones + 9) / 12);

  // Calcular la frecuencia exacta de la nota
  const exactFrequency = a4Frequency * Math.pow(2, roundedSemitones / 12);

  const noteNames = useFlats ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP;

  return {
    note: noteNames[noteIndex],
    octave,
    frequency: exactFrequency,
    cents
  };
}

/**
 * Obtiene el color basado en qué tan afinado está
 * Verde = afinado, amarillo = cerca, rojo = desafinado
 */
export function getCentsColor(cents: number): string {
  const absCents = Math.abs(cents);

  if (absCents <= 5) {
    return '#22c55e'; // Verde - afinado
  } else if (absCents <= 15) {
    return '#84cc16'; // Verde-amarillo
  } else if (absCents <= 25) {
    return '#eab308'; // Amarillo
  } else if (absCents <= 40) {
    return '#f97316'; // Naranja
  } else {
    return '#ef4444'; // Rojo - muy desafinado
  }
}
