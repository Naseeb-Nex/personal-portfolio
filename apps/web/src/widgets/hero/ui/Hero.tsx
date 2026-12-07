import React, { useCallback, useEffect, useRef } from 'react';
import { SpectralGradientBg } from '../lib/SpectralGradientBg';
import { XylophoneScene } from '../lib/XylophoneScene';
import type { RobotScene } from '../lib/robot';
import { HeroContent } from './HeroContent';
import { RobotFace } from './RobotFace';
import './Hero.css';

export const Hero: React.FC = () => {
  const spectralContainerRef = useRef<HTMLDivElement>(null);
  const spectralCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<XylophoneScene | null>(null);
  const robotSceneRef = useRef<RobotScene | null>(null);

  const handleRobotReady = useCallback((robotScene: RobotScene) => {
    robotSceneRef.current = robotScene;
  }, []);

  useEffect(() => {
    if (!spectralContainerRef.current || !spectralCanvasRef.current) return;

    const spectralBg = new SpectralGradientBg({
      canvas: spectralCanvasRef.current,
      container: spectralContainerRef.current,
    });

    return () => {
      spectralBg.dispose();
    };
  }, []);

  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const scene = new XylophoneScene({
      canvas: canvasRef.current,
      container: containerRef.current,
      onBarStrike: () => {
        robotSceneRef.current?.notifyXylophoneStrike();
      },
    });
    sceneRef.current = scene;

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []); // Run once on mount

  return (
    <section className="hero-container" aria-label="Interactive 3D Glass Hero with lilpix robot">
      {/* Animated spectral mesh gradient background */}
      <div ref={spectralContainerRef} className="hero-spectral-bg" aria-hidden="true">
        <canvas ref={spectralCanvasRef} className="hero-spectral-canvas" />
      </div>

      {/* Background Xylophone WebGL canvas */}
      <div ref={containerRef} className="hero-canvas-wrap" aria-hidden="true">
        <canvas ref={canvasRef} className="hero-canvas" />
      </div>

      {/* Top-left minimal wordmark */}
      <span className="hero-wordmark">
        <span className="hero-wordmark-base">Naseeb</span>
        <span className="fx-shimmer">Nex</span>
      </span>

      {/* Foreground Hero Layout */}
      <div className="hero-content-wrap">
        <div className="hero-left-col">
          <HeroContent />
        </div>
        <div className="hero-right-col">
          <RobotFace onReady={handleRobotReady} />
        </div>
      </div>
    </section>
  );
};
