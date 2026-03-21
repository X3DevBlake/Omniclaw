import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Box } from '@react-three/drei';
import * as THREE from 'three';

function BarNodes({ data, dataKey, color }: { data: any[], dataKey: string, color: string }) {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(Date.now() / 2000) * 0.1;
      groupRef.current.rotation.x = Math.cos(Date.now() / 3000) * 0.05;
    }
  });

  if (!data || data.length === 0) return null;

  const width = 4;
  const height = 2;
  const barWidth = width / data.length * 0.8;

  return (
    <group ref={groupRef}>
      {data.map((d, i) => {
        const x = (i / data.length) * width - width / 2 + barWidth / 2;
        const val = (d[dataKey] / 100) * height;
        return (
          <Box key={i} args={[barWidth, val, 0.2]} position={[x, -1 + val / 2, 0]}>
            <meshStandardMaterial color={color} transparent opacity={0.8} />
          </Box>
        );
      })}
    </group>
  );
}

export default function BarChart3D({ data, dataKey, color }: { data: any[], dataKey: string, color: string }) {
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas camera={{ position: [0, 0, 4], fov: 50 }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} />
        <BarNodes data={data} dataKey={dataKey} color={color} />
      </Canvas>
    </div>
  );
}
