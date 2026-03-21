import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Box, Text, Line } from '@react-three/drei';
import * as THREE from 'three';

function GanttNodes({ tasks }: { tasks: any[] }) {
  const groupRef = useRef<THREE.Group>(null);
  
  const dependentCounts: Record<string, number> = {};
  tasks.forEach(t => {
    (t.dependencies || []).forEach((depId: string) => {
      dependentCounts[depId] = (dependentCounts[depId] || 0) + 1;
    });
  });

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(Date.now() / 2000) * 0.1;
      groupRef.current.rotation.x = Math.cos(Date.now() / 3000) * 0.05;
    }
  });

  const timeScale = 0.2;
  const ySpacing = 0.4;

  return (
    <group ref={groupRef} position={[-2, tasks.length * ySpacing / 2, 0]}>
      {tasks.map((t, i) => {
        const x = t.duration * timeScale / 2;
        const y = -i * ySpacing;
        const width = t.duration * timeScale;
        const isCritical = (dependentCounts[t.id] || 0) > 1;
        const isBottleneck = (t.dependencies || []).length > 1;
        const color = isCritical ? "#ef4444" : t.status === "completed" ? "#4ade80" : "#eab308";

        return (
          <group key={t.id} position={[0, y, 0]}>
            {/* Background bar */}
            <Box args={[width, 0.15, 0.1]} position={[x, 0, -0.05]}>
              <meshBasicMaterial color={color} transparent opacity={0.2} wireframe={isBottleneck} />
            </Box>
            
            {/* Progress bar */}
            <Box args={[width * (t.progress / 100), 0.15, 0.1]} position={[x - width/2 + (width * (t.progress / 100))/2, 0, 0]}>
              <meshBasicMaterial color={color} transparent opacity={0.8} />
            </Box>

            {/* Label */}
            <Text position={[width + 0.2, 0, 0]} fontSize={0.1} color={isCritical ? "#ef4444" : "#9ca3af"} anchorX="left" anchorY="middle">
              {t.title} {isBottleneck ? "!" : ""}
            </Text>

            {/* Dependencies */}
            {(t.dependencies || []).map((depId: string) => {
              const depIndex = tasks.findIndex(task => task.id === depId);
              if (depIndex !== -1) {
                const depY = (i - depIndex) * ySpacing;
                const depX = tasks[depIndex].duration * timeScale;
                return (
                  <Line 
                    key={`${t.id}-${depId}`}
                    points={[[depX, depY, 0], [depX + 0.1, depY, 0], [depX + 0.1, 0, 0], [0, 0, 0]]}
                    color={isCritical ? "#ef4444" : "#00ffff"}
                    lineWidth={1}
                    transparent
                    opacity={0.4}
                  />
                );
              }
              return null;
            })}
          </group>
        );
      })}
    </group>
  );
}

export default function GanttChart3D({ tasks }: { tasks: any[] }) {
  return (
    <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: 8, padding: 8, marginTop: 10, border: "1px solid rgba(0,255,255,0.1)", height: Math.max(200, tasks.length * 40 + 40), position: 'relative' }}>
      <div style={{ fontSize: 8, color: "#9ca3af", marginBottom: 8, textTransform: "uppercase", display: "flex", justifyContent: "space-between", position: 'absolute', top: 8, left: 8, right: 8, zIndex: 10 }}>
        <span>4D Timeline / Gantt View</span>
        <span style={{ color: "#ef4444", fontSize: 7 }}>Critical Path Highlighted</span>
      </div>
      <div style={{ width: '100%', height: '100%' }}>
        <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
          <ambientLight intensity={0.5} />
          <pointLight position={[10, 10, 10]} />
          <GanttNodes tasks={tasks} />
        </Canvas>
      </div>
    </div>
  );
}
