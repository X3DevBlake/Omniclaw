import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function Tesseract({ color = "#3b82f6", nodeColor = "#ef4444" }: { color?: string, nodeColor?: string }) {
  const groupRef = useRef<THREE.Group>(null);
  const linesRef = useRef<THREE.LineSegments>(null);
  const nodesRef = useRef<THREE.InstancedMesh>(null);
  
  const { vertices, edges } = useMemo(() => {
    const v = [];
    for (let i = 0; i < 16; i++) {
      v.push([(i & 1) ? 1 : -1, (i & 2) ? 1 : -1, (i & 4) ? 1 : -1, (i & 8) ? 1 : -1]);
    }
    const e = [];
    for (let i = 0; i < 16; i++) {
      for (let j = 0; j < 4; j++) {
        const neighbor = i ^ (1 << j);
        if (i < neighbor) e.push([i, neighbor]);
      }
    }
    return { vertices: v, edges: e };
  }, []);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(edges.length * 2 * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [edges]);

  useFrame(({ clock }) => {
    const angle = clock.getElapsedTime() * 0.5;
    const aX = angle * 1.5, aY = angle * 1.2, aZ = angle * 0.8, aW = angle * 1.1;
    const cosX = Math.cos(aX), sinX = Math.sin(aX);
    const cosY = Math.cos(aY), sinY = Math.sin(aY);
    const cosZ = Math.cos(aZ), sinZ = Math.sin(aZ);
    const cosW = Math.cos(aW), sinW = Math.sin(aW);
    
    const projected = vertices.map(v => {
      let [x, y, z, w] = v;
      let t = x * cosX - y * sinX; y = x * sinX + y * cosX; x = t;
      t = x * cosY - z * sinY; z = x * sinY + z * cosY; x = t;
      t = x * cosZ - w * sinZ; w = x * sinZ + w * cosZ; x = t;
      t = y * cosW - w * sinW; w = y * sinW + w * cosW; y = t;
      
      const distance = 3;
      const denom = distance - w;
      const w_proj = 1 / (Math.abs(denom) < 0.001 ? 0.001 * Math.sign(denom || 1) : denom);

      return new THREE.Vector3(x * w_proj, y * w_proj, z * w_proj);
    });

    if (linesRef.current) {
      const positions = linesRef.current.geometry.attributes.position.array as Float32Array;
      let idx = 0;
      for (let i = 0; i < edges.length; i++) {
        const p1 = projected[edges[i][0]];
        const p2 = projected[edges[i][1]];
        positions[idx++] = p1.x; positions[idx++] = p1.y; positions[idx++] = p1.z;
        positions[idx++] = p2.x; positions[idx++] = p2.y; positions[idx++] = p2.z;
      }
      linesRef.current.geometry.attributes.position.needsUpdate = true;
    }

    if (nodesRef.current) {
      const dummy = new THREE.Object3D();
      for (let i = 0; i < projected.length; i++) {
        dummy.position.copy(projected[i]);
        dummy.updateMatrix();
        nodesRef.current.setMatrixAt(i, dummy.matrix);
      }
      nodesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={groupRef}>
      <lineSegments ref={linesRef} geometry={geometry}>
        <lineBasicMaterial color={color} transparent opacity={0.6} />
      </lineSegments>
      <instancedMesh ref={nodesRef} args={[undefined, undefined, 16]}>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshBasicMaterial color={nodeColor} />
      </instancedMesh>
    </group>
  );
}

export default function FourDWhiteboard3D({ color, nodeColor }: { color?: string, nodeColor?: string }) {
  return (
    <div style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}>
      <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
        <Tesseract color={color} nodeColor={nodeColor} />
      </Canvas>
    </div>
  );
}
