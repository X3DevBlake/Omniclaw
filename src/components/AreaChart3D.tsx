import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, Box } from '@react-three/drei';
import * as THREE from 'three';

function AreaNodes({ data, dataKey, color }: { data: any[], dataKey: string, color: string }) {
  const groupRef = useRef<THREE.Group>(null);
  
  const points = useMemo(() => {
    if (!data || data.length === 0) return [new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0)];
    if (data.length === 1) return [new THREE.Vector3(0, (data[0][dataKey] / 100) * 2 - 1, 0), new THREE.Vector3(1, (data[0][dataKey] / 100) * 2 - 1, 0)];
    const arr = [];
    const width = 4;
    const height = 2;
    for (let i = 0; i < data.length; i++) {
      const x = (i / (data.length - 1)) * width - width / 2;
      const y = (data[i][dataKey] / 100) * height - height / 2;
      arr.push(new THREE.Vector3(x, y, 0));
    }
    return arr;
  }, [data, dataKey]);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(Date.now() / 2000) * 0.1;
      groupRef.current.rotation.x = Math.cos(Date.now() / 3000) * 0.05;
    }
  });

  return (
    <group ref={groupRef}>
      <Line points={points} color={color} lineWidth={2} />
      {/* Area fill effect */}
      {points.map((p, i) => {
        if (i === 0) return null;
        const prev = points[i - 1];
        const width = p.x - prev.x;
        const height = (p.y + prev.y) / 2 + 1; // +1 to offset from bottom
        return (
          <Box key={i} args={[width, height, 0.1]} position={[prev.x + width / 2, -1 + height / 2, 0]}>
            <meshBasicMaterial color={color} transparent opacity={0.2} />
          </Box>
        );
      })}
    </group>
  );
}

export default function AreaChart3D({ data, dataKeys, colors }: { data: any[], dataKeys: string[], colors: string[] }) {
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas camera={{ position: [0, 0, 4], fov: 50 }}>
        <ambientLight intensity={0.5} />
        {dataKeys.map((key, i) => (
          <group key={key} position={[0, 0, -i * 0.5]}>
            <AreaNodes data={data} dataKey={key} color={colors[i]} />
          </group>
        ))}
      </Canvas>
    </div>
  );
}
