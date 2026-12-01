import React, { useEffect, useRef } from 'react';
import { RobotScene } from '../lib/robot';
import './RobotFace.css';

export const RobotFace: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<RobotScene | null>(null);


  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const scene = new RobotScene({
      canvas: canvasRef.current,
      container: containerRef.current,
    });
    sceneRef.current = scene;

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []); // Run once on mount

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      sceneRef.current?.nextExpression();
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
