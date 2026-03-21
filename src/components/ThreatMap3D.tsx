import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';

function ThreatNodes() {
  const groupRef = useRef<THREE.Group>(null);
  const [pings, setPings] = useState<any[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      const newPing = {
        id: Date.now(),
        pos: new THREE.Vector3(
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 4
        ),
        createdAt: Date.now()
      };
      setPings(prev => [...prev, newPing].slice(-5));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y += 0.002;
      groupRef.current.rotation.x += 0.001;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Central core */}
      <Sphere args={[0.5, 32, 32]}>
        <MeshDistortMaterial color="#ff3366" distort={0.4} speed={2} transparent opacity={0.3} wireframe />
      </Sphere>
      
      {pings.map((ping) => (
        <PingNode key={ping.id} pos={ping.pos} createdAt={ping.createdAt} />
      ))}
    </group>
  );
}

function PingNode({ pos, createdAt }: { pos: THREE.Vector3, createdAt: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame(() => {
    if (meshRef.current) {
      const age = (Date.now() - createdAt) / 1000;
      const scale = Math.min(age * 2, 4);
      const opacity = Math.max(1 - age / 2, 0);
      meshRef.current.scale.set(scale, scale, scale);
      (meshRef.current.material as THREE.MeshBasicMaterial).opacity = opacity;
    }
  });

  return (
    <Sphere ref={meshRef} position={pos} args={[0.1, 16, 16]}>
      <meshBasicMaterial color="#ff3366" transparent opacity={1} wireframe />
    </Sphere>
  );
}

export default function ThreatMap3D() {
  return (
    <div style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}>
      <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
        <ThreatNodes />
      </Canvas>
    </div>
  );
}