import { useState } from 'react';
import { useAudioAnalyzer } from '../hooks/useAudioAnalyzer';
import { frequencyToNote, getCentsColor } from '../utils/noteUtils';
import './Tuner.css';

export function Tuner() {
  const { isListening, frequency, error, startListening, stopListening } = useAudioAnalyzer();
  const [useFlats, setUseFlats] = useState(false);
  const [a4Frequency, setA4Frequency] = useState(440);

  const noteInfo = frequency ? frequencyToNote(frequency, a4Frequency, useFlats) : null;

  const handleToggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  return (
    <div className="tuner">
      <header className="tuner-header">
        <h1>Tuner</h1>
      </header>

      <main className="tuner-main">
        {/* Display de la nota */}
        <div className="note-display">
          {noteInfo ? (
            <>
              <div
                className="note-name"
                style={{ color: getCentsColor(noteInfo.cents) }}
              >
                {noteInfo.note}
                <span className="octave">{noteInfo.octave}</span>
              </div>
              <div className="frequency">
                {frequency?.toFixed(1)} Hz
              </div>
            </>
          ) : (
            <div className="note-name placeholder">
              {isListening ? '-' : '--'}
            </div>
          )}
        </div>

        {/* Indicador de cents */}
        <div className="cents-indicator">
          <div className="cents-bar">
            <div className="cents-center" />
            {noteInfo && (
              <div
                className="cents-marker"
                style={{
                  left: `${50 + noteInfo.cents}%`,
                  backgroundColor: getCentsColor(noteInfo.cents),
                }}
              />
            )}
          </div>
          <div className="cents-labels">
            <span>-50</span>
            <span>0</span>
            <span>+50</span>
          </div>
          {noteInfo && (
            <div
              className="cents-value"
              style={{ color: getCentsColor(noteInfo.cents) }}
            >
              {noteInfo.cents > 0 ? '+' : ''}{noteInfo.cents} cents
            </div>
          )}
        </div>

        {/* Botón principal */}
        <button
          className={`listen-button ${isListening ? 'listening' : ''}`}
          onClick={handleToggleListening}
        >
          {isListening ? 'Detener' : 'Iniciar'}
        </button>

        {/* Error */}
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}
      </main>

      {/* Configuraciones */}
      <footer className="tuner-settings">
        <div className="setting">
          <label>Notación:</label>
          <div className="toggle-buttons">
            <button
              className={!useFlats ? 'active' : ''}
              onClick={() => setUseFlats(false)}
            >
              # Sostenido
            </button>
            <button
              className={useFlats ? 'active' : ''}
              onClick={() => setUseFlats(true)}
            >
              b Bemol
            </button>
          </div>
        </div>

        <div className="setting">
          <label>A4 = {a4Frequency} Hz</label>
          <input
            type="range"
            min="430"
            max="450"
            value={a4Frequency}
            onChange={(e) => setA4Frequency(Number(e.target.value))}
          />
        </div>
      </footer>
    </div>
  );
}
