import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { MeshDistortMaterial, Sphere, Float } from '@react-three/drei';
import * as THREE from 'three';

function AvatarMesh({ emotion, color, speaking }: { emotion: string, color: string, speaking: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.elapsedTime * 0.5;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.3;
      
      if (speaking) {
        const scale = 1 + Math.sin(state.clock.elapsedTime * 10) * 0.1;
        meshRef.current.scale.set(scale, scale, scale);
      } else {
        const idleScale = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.03;
        const targetScale = new THREE.Vector3(idleScale, idleScale, idleScale);
        meshRef.current.scale.lerp(targetScale, 0.1);
      }
    }
  });

  let distort = 0.3;
  let speed = 2;
  
  if (emotion === "thinking") {
    distort = 0.6;
    speed = 5;
  } else if (emotion === "happy") {
    distort = 0.4;
    speed = 3;
  } else if (emotion === "error") {
    distort = 0.8;
    speed = 10;
  }

  return (
    <Float speed={speed} rotationIntensity={1} floatIntensity={2}>
      <Sphere ref={meshRef} args={[1, 64, 64]}>
        <MeshDistortMaterial 
          color={color} 
          envMapIntensity={1} 
          clearcoat={1} 
          clearcoatRoughness={0.1} 
          metalness={0.8} 
          roughness={0.2} 
          distort={distort} 
          speed={speed} 
        />
      </Sphere>
    </Float>
  );
}

export default function AgentAvatar3D({ emotion = "neutral", color = "#00ffff", speaking = false, size = '100%' }: any) {
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', overflow: 'hidden', background: 'rgba(0,0,0,0.5)', border: `1px solid ${color}40`, position: 'relative' }}>
      <Canvas camera={{ position: [0, 0, 3], fov: 45 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <pointLight position={[-10, -10, -10]} color={color} intensity={2} />
        <AvatarMesh emotion={emotion} color={color} speaking={speaking} />
      </Canvas>
    </div>
  );
}
