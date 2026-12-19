"use client";

import React, { Component, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Text } from "@react-three/drei";
import * as THREE from "three";

function LightningBoltMesh() {
  const boltShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0.15, 0.95);
    s.lineTo(-0.48, 0.05);
    s.lineTo(-0.04, 0.05);
    s.lineTo(-0.22, -0.95);
    s.lineTo(0.48, -0.02);
    s.lineTo(0.03, -0.02);
    s.closePath();
    return s;
  }, []);

  const geometry = useMemo(
    () =>
      new THREE.ExtrudeGeometry(boltShape, {
        depth: 0.24,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.04,
        bevelThickness: 0.04,
      }),
    [boltShape]
  );

  const meshRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.85) * 0.28;
  });

  return (
    <mesh ref={meshRef} geometry={geometry} position={[0, 0.55, -0.08]}>
      <meshStandardMaterial
        color="#facc15"
        emissive="#ef4444"
        emissiveIntensity={0.85}
        metalness={0.78}
        roughness={0.2}
      />
    </mesh>
  );
}

function PrecisionRings() {
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.45;
      ring1Ref.current.rotation.x += delta * 0.14;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.32;
      ring2Ref.current.rotation.y += delta * 0.24;
    }
  });

  return (
    <group position={[0, 0.1, -0.35]}>
      <mesh ref={ring1Ref}>
        <torusGeometry args={[2.08, 0.038, 16, 96]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#dc2626"
          emissiveIntensity={0.9}
          metalness={0.7}
          roughness={0.25}
        />
      </mesh>
      <mesh ref={ring2Ref} rotation={[Math.PI / 3, 0.38, 0]}>
        <torusGeometry args={[2.42, 0.024, 16, 96]} />
        <meshStandardMaterial
          color="#facc15"
          emissive="#eab308"
          emissiveIntensity={0.75}
          metalness={0.7}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}

function VoltgoWordmarkScene() {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.12;
    groupRef.current.rotation.x = Math.cos(state.clock.elapsedTime * 0.3) * 0.04;
  });

  return (
    <>
      <ambientLight intensity={0.7} />
      <pointLight position={[4, 4, 5]} intensity={26} color="#facc15" />
      <pointLight position={[-4, -3, 4]} intensity={24} color="#ef4444" />

      <Float speed={1.5} rotationIntensity={0.12} floatIntensity={0.35}>
        <group ref={groupRef}>
          <PrecisionRings />
          <LightningBoltMesh />

          {/* Dark crimson bevel shadow */}
          <Text
            position={[0, -0.8, -0.09]}
            fontSize={0.92}
            letterSpacing={0.16}
            anchorX="center"
            anchorY="middle"
          >
            VOLTGO
            <meshBasicMaterial color="#991b1b" transparent opacity={0.85} />
          </Text>

          {/* Crisp metallic white-yellow wordmark with red edge */}
          <Text
            position={[0, -0.78, 0.05]}
            fontSize={0.92}
            letterSpacing={0.16}
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.022}
            outlineColor="#ef4444"
          >
            VOLTGO
            <meshStandardMaterial
              color="#fafafa"
              emissive="#facc15"
              emissiveIntensity={0.42}
              metalness={0.65}
              roughness={0.22}
            />
          </Text>
        </group>
      </Float>
    </>
  );
}

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-center">
          <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full border border-red-500/50 bg-red-500/10">
            <span className="text-3xl font-black text-yellow-400">⚡</span>
          </div>
          <p className="neon-text-gradient text-3xl font-black tracking-[0.25em]">VOLTGO</p>
          <p className="mt-1 text-xs text-zinc-400">Your Power. Your Journey.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export function VoltgoLogo3D() {
  return (
    <div className="relative h-[290px] w-full sm:h-[340px] lg:h-[390px]">
      <div className="pointer-events-none absolute inset-0 rounded-2xl bg-[radial-gradient(circle_at_center,rgba(239,68,68,0.14),rgba(250,204,21,0.06)_48%,transparent_72%)]" />
      <WebGLErrorBoundary>
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 5.4], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        >
          <VoltgoWordmarkScene />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
