import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere } from '@react-three/drei';
import * as THREE from 'three';

function SyncNodes() {
  const groupRef = useRef<THREE.Group>(null);
  const linesRef = useRef<THREE.LineSegments>(null);
  const nodeCount = 20;
  
  const nodes = useMemo(() => {
    const arr = [];
    for (let i = 0; i < nodeCount; i++) {
      arr.push({
        pos: new THREE.Vector3(
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 4
        ),
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.02,
          (Math.random() - 0.5) * 0.02,
          (Math.random() - 0.5) * 0.02
        )
      });
    }
    return arr;
  }, [nodeCount]);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y += 0.005;
      groupRef.current.rotation.x += 0.002;
    }
    
    // Update node positions
    nodes.forEach(node => {
      node.pos.add(node.vel);
      if (node.pos.x > 2 || node.pos.x < -2) node.vel.x *= -1;
      if (node.pos.y > 2 || node.pos.y < -2) node.vel.y *= -1;
      if (node.pos.z > 2 || node.pos.z < -2) node.vel.z *= -1;
    });

    if (linesRef.current) {
      const positions = [];
      for (let i = 0; i < nodeCount; i++) {
        for (let j = i + 1; j < nodeCount; j++) {
          if (nodes[i].pos.distanceTo(nodes[j].pos) < 2.0) {
            positions.push(
              nodes[i].pos.x, nodes[i].pos.y, nodes[i].pos.z,
              nodes[j].pos.x, nodes[j].pos.y, nodes[j].pos.z
            );
          }
        }
      }
      linesRef.current.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    }
  });

  return (
    <group ref={groupRef}>
      {nodes.map((node, i) => (
        <Sphere key={i} position={node.pos} args={[0.05, 8, 8]}>
          <meshBasicMaterial color="#00ffff" transparent opacity={0.8} />
        </Sphere>
      ))}
      <lineSegments ref={linesRef}>
        <bufferGeometry />
        <lineBasicMaterial color="#00ffff" transparent opacity={0.3} />
      </lineSegments>
    </group>
  );
}

export default function NeuralSync3D() {
  return (
    <div style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}>
      <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
        <SyncNodes />
      </Canvas>
    </div>
  );
}
