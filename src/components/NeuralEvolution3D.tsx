import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, Sphere, OrbitControls, Stars } from '@react-three/drei';
import { EffectComposer, Bloom, ChromaticAberration } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';

function NetworkNodes({ active }: { active: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const nodeCount = 80;
  
  const nodes = useMemo(() => {
    const arr = [];
    for (let i = 0; i < nodeCount; i++) {
      arr.push(new THREE.Vector3(
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12
      ));
    }
    return arr;
  }, [nodeCount]);

  const lines = useMemo(() => {
    const arr = [];
    for (let i = 0; i < nodeCount; i++) {
      for (let j = i + 1; j < nodeCount; j++) {
        if (nodes[i].distanceTo(nodes[j]) < 3.5) {
          arr.push([nodes[i], nodes[j]]);
        }
      }
    }
    return arr;
  }, [nodes, nodeCount]);

  useFrame((state) => {
    if (groupRef.current) {
      const speed = active ? 0.5 : 0.1;
      groupRef.current.rotation.y += speed * 0.01;
      groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * speed * 0.5) * 0.2;
      
      // Pulse effect
      const scale = 1 + Math.sin(state.clock.elapsedTime * (active ? 4 : 1)) * 0.05;
      groupRef.current.scale.set(scale, scale, scale);
    }
  });

  const nodeColor = active ? "#00ffff" : "#ff0088";
  const lineColor = active ? "#ff0088" : "#00ffff";

  return (
    <group ref={groupRef}>
      {nodes.map((pos, i) => (
        <Sphere key={i} position={pos} args={[0.1, 16, 16]}>
          <meshStandardMaterial color={nodeColor} emissive={nodeColor} emissiveIntensity={active ? 2 : 1} toneMapped={false} />
        </Sphere>
      ))}
      {lines.map((line, i) => (
        <Line key={i} points={line} color={lineColor} lineWidth={active ? 2 : 1} transparent opacity={active ? 0.4 : 0.2} />
      ))}
    </group>
  );
}

export default function NeuralEvolution3D({ active = false }: { active?: boolean }) {
  return (
    <div style={{ width: '100%', height: '100%', minHeight: 400, background: 'rgba(0,0,0,0.8)', borderRadius: 12, overflow: 'hidden', position: 'relative' }}>
      <Canvas camera={{ position: [0, 0, 18], fov: 60 }}>
        <color attach="background" args={['#050510']} />
        <ambientLight intensity={0.2} />
        <pointLight position={[10, 10, 10]} intensity={1} />
        <Stars radius={50} depth={50} count={2000} factor={4} saturation={0} fade speed={active ? 2 : 0.5} />
        <NetworkNodes active={active} />
        <OrbitControls enableZoom={true} autoRotate autoRotateSpeed={active ? 2 : 0.5} />
        <EffectComposer>
          <Bloom luminanceThreshold={0.2} luminanceSmoothing={0.9} height={300} intensity={1.5} />
          {active && <ChromaticAberration blendFunction={BlendFunction.NORMAL} offset={new THREE.Vector2(0.002, 0.002)} />}
        </EffectComposer>
      </Canvas>
      <div style={{ position: 'absolute', bottom: 10, left: 10, color: active ? '#00ffff' : '#ff0088', fontSize: 10, fontFamily: "'Orbitron', sans-serif", textShadow: `0 0 5px ${active ? '#00ffff' : '#ff0088'}` }}>
        NEURAL TOPOLOGY: {active ? 'EVOLVING' : 'IDLE'}
      </div>
    </div>
  );
}
