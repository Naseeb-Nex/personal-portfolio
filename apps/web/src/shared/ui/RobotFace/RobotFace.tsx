import React, { useEffect, useRef } from 'react';
import { RobotScene, type ExpressionName, type Leds } from './robot';
import './RobotFace.css';

export interface RobotFaceProps {
  onReady?: (scene: RobotScene) => void;
  choreographed?: boolean;
  expression?: ExpressionName;
  ledOverride?: Leds | null;
  scrollProgressRef?: { current: number };
  className?: string;
}

export const RobotFace: React.FC<RobotFaceProps> = ({
  onReady,
  choreographed = false,
  expression,
  ledOverride,
  scrollProgressRef,
  className,
}) => {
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
      choreographed,
      initialExpression: expression,
      scrollProgressRef,
    });
    if (ledOverride !== undefined) {
      scene.setLedOverride(ledOverride);
    }
    sceneRef.current = scene;
    onReadyRef.current?.(scene);

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
    // Mount/unmount lifecycle only; expression & ledOverride sync in dedicated effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (expression && sceneRef.current) {
      sceneRef.current.setExpression(expression);
    }
  }, [expression]);

  useEffect(() => {
    if (ledOverride !== undefined && sceneRef.current) {
      sceneRef.current.setLedOverride(ledOverride);
    }
  }, [ledOverride]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      sceneRef.current?.poke();
    }
  };

  return (
    <div
      ref={containerRef}
      className={className ? `hero-robot-wrapper ${className}` : 'hero-robot-wrapper'}
      role="button"
      tabIndex={0}
      aria-label="Interactive robot"
      onKeyDown={handleKeyDown}
    >
      <canvas ref={canvasRef} className="hero-robot-canvas" />
    </div>
  );
};
