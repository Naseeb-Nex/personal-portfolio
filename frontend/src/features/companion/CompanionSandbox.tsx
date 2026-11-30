import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Float, Lightformer, Environment } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { Bot } from "./Bot.tsx";
import { EXPRESSION_NAMES, type ExpressionName } from "./expressions.ts";

export function CompanionSandbox() {
  const [exprIndex, setExprIndex] = useState(0);
  const [gazeOverride, setGazeOverride] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const expr = params.get("expr") as ExpressionName | null;
    if (expr && EXPRESSION_NAMES.includes(expr)) {
      setExprIndex(EXPRESSION_NAMES.indexOf(expr));
    }
    const gaze = params.get("gaze");
    if (gaze === "left") setGazeOverride({ x: -1, y: 0 });
    else if (gaze === "right") setGazeOverride({ x: 1, y: 0 });
    else if (gaze === "center") setGazeOverride({ x: 0, y: 0 });
  }, []);

  const currentExpr = EXPRESSION_NAMES[exprIndex];

  const cycle = () => {
    setExprIndex((i) => (i + 1) % EXPRESSION_NAMES.length);
  };

  return (
    <div
      data-testid="companion-sandbox"
      style={{
        width: "100vw",
        height: "100vh",
        background: "#0a0a0c",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 16,
          left: 16,
          zIndex: 10,
          color: "#fff",
          fontFamily: "sans-serif",
          fontSize: 14,
          display: "flex",
          gap: 12,
          alignItems: "center",
          background: "rgba(0,0,0,0.6)",
          padding: "8px 16px",
          borderRadius: 8,
        }}
      >
        <span>
          Expr: <strong data-testid="expr-name">{currentExpr}</strong>
        </span>
        <button
          data-testid="cycle-expr-btn"
          onClick={cycle}
          style={{
            padding: "4px 8px",
            background: "#1A2FFB",
            color: "#fff",
            border: "none",
            borderRadius: 4,
            cursor: "pointer",
          }}
        >
          Cycle
        </button>
      </div>

      <div style={{ width: 400, height: 400, position: "relative" }}>
        <Canvas
          shadows
          camera={{ position: [0, 0, 35], fov: 35 }}
          gl={{ antialias: false, powerPreference: "high-performance" }}
        >
          <ambientLight intensity={0.25} />
          <directionalLight
            position={[10, 18, 14]}
            intensity={1.2}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <Environment resolution={256}>
            <Lightformer intensity={2} position={[0, 5, -9]} scale={[10, 10, 1]} />
            <Lightformer
              intensity={1.5}
              position={[-5, 1, -1]}
              rotation-y={Math.PI / 2}
              scale={[50, 2, 1]}
            />
            <Lightformer
              intensity={1.5}
              position={[10, 1, 0]}
              rotation-y={-Math.PI / 2}
              scale={[50, 2, 1]}
            />
          </Environment>

          <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
            <Bot
              expression={currentExpr}
              shell="graphite"
              leds={true}
              follow={true}
              onClick={cycle}
              gazeOverride={gazeOverride}
            />
          </Float>

          <EffectComposer multisampling={4}>
            <Bloom
              mipmapBlur
              luminanceThreshold={1}
              luminanceSmoothing={0}
              intensity={1.6}
              radius={0.7}
            />
          </EffectComposer>
        </Canvas>
      </div>
    </div>
  );
}
