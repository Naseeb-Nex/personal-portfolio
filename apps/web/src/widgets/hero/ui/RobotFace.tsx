import React, { useEffect, useRef } from 'react';
import { RobotScene, type Leds } from '../lib/robot';
import './RobotFace.css';

export interface RobotFaceProps {
  onReady?: (scene: RobotScene) => void;
  /** Disable autonomous emotion/pointer behaviour; caller drives via onReady ref. */
  manualMode?: boolean;
  /** Initial LED override for manual mode. */
  ledOverride?: Leds | null;
}

export const RobotFace: React.FC<RobotFaceProps> = ({ onReady, manualMode = false, ledOverride = null }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<RobotScene | null>(null);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const scene = new RobotScene({
      canvas: canvasRef.current,
      container: containerRef.current,
      manualMode,
      ledOverride,
    });
    sceneRef.current = scene;
    onReadyRef.current?.(scene);

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, [manualMode, ledOverride]); // manual props are static for a given instance (manifesto stage)

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      sceneRef.current?.poke();
    }
  };

  return (
    <div
      ref={containerRef}
      className="hero-robot-wrapper"
      role="button"
      tabIndex={0}
      aria-label="Interactive robot"
      onKeyDown={handleKeyDown}
    >
      <canvas ref={canvasRef} className="hero-robot-canvas" />
    </div>
  );
};
