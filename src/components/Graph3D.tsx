import React, { useMemo, useRef, forwardRef, useImperativeHandle } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Grid, Center, GizmoHelper, GizmoViewport, Text } from '@react-three/drei';
import * as THREE from 'three';
import { all, create } from 'mathjs';

import { useTheme } from '../context/ThemeContext';

const math = create(all);

interface Graph3DProps {
  coordinateMapping: { x: string; y: string; z: string };
  actorFunction: string;
  uRange: [number, number];
  vRange: [number, number];
  wRange: [number, number];
  showAxes?: boolean;
  showGrids?: boolean;
}

const ContourMaterial = () => {
  const { theme } = useTheme();
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const shaderArgs = useMemo(() => ({
    uniforms: {
      uColor: { value: theme === 'dark' ? new THREE.Color('#3b82f6') : new THREE.Color('#2563eb') },
      uContourColor: { value: theme === 'dark' ? new THREE.Color('#ffffff') : new THREE.Color('#1e293b') },
      uContourSpacing: { value: 0.5 },
      uContourWidth: { value: 0.02 },
      uLightPos: { value: new THREE.Vector3(10, 10, 10) },
      uAmbientIntensity: { value: 0.3 },
      uSpecularColor: { value: new THREE.Color('#ffffff') },
      uShininess: { value: 32.0 },
    },
    vertexShader: `
      varying float vW;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying vec3 vWorldPosition;

      void main() {
        vW = position.z; // We use the z coordinate of the geometry as the 'w' parameter for contours
        vNormal = normalize(normalMatrix * normal);
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uContourColor;
      uniform float uContourSpacing;
      uniform float uContourWidth;
      uniform vec3 uLightPos;
      uniform float uAmbientIntensity;
      uniform vec3 uSpecularColor;
      uniform float uShininess;

      varying float vW;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying vec3 vWorldPosition;

      void main() {
        // Lighting
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);
        vec3 lightDir = normalize(uLightPos - vWorldPosition);
        
        // Ambient
        vec3 ambient = uAmbientIntensity * uColor;
        
        // Diffuse
        float diff = max(dot(normal, lightDir), 0.0);
        vec3 diffuse = diff * uColor;
        
        // Specular (Blinn-Phong)
        vec3 halfDir = normalize(lightDir + viewDir);
        float spec = pow(max(dot(normal, halfDir), 0.0), uShininess);
        vec3 specular = spec * uSpecularColor;

        // Contours based on the 'w' parameter
        float contour = mod(vW, uContourSpacing);
        float line = smoothstep(uContourWidth, 0.0, contour) + smoothstep(uContourSpacing - uContourWidth, uContourSpacing, contour);
        
        vec3 baseColor = ambient + diffuse + specular;
        vec3 finalColor = mix(baseColor, uContourColor, line * 0.4);
        
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `,
  }), [theme]);

  return <shaderMaterial ref={materialRef} args={[shaderArgs]} side={THREE.DoubleSide} />;
};


interface SurfaceProps {
  coordinateMapping: { x: string; y: string; z: string };
  actorFunction: string;
  uRange: [number, number];
  vRange: [number, number];
}

const Surface = ({ coordinateMapping, actorFunction, uRange, vRange }: SurfaceProps) => {
  const mesh = useMemo(() => {
    const [uMin, uMax] = uRange;
    const [vMin, vMax] = vRange;
    const segments = 100;
    // We create a flat plane in UV space
    const geometry = new THREE.PlaneGeometry(uMax - uMin, vMax - vMin, segments, segments);
    
    const vertices = geometry.attributes.position.array;
    const xCompiled = math.compile(coordinateMapping.x);
    const yCompiled = math.compile(coordinateMapping.y);
    const zCompiled = math.compile(coordinateMapping.z);
    const actorCompiled = math.compile(actorFunction);

    for (let i = 0; i < vertices.length; i += 3) {
      // Map plane coordinates to u, v coordinates
      const u = vertices[i] + (uMin + uMax) / 2;
      const v = vertices[i + 1] + (vMin + vMax) / 2;
      
      try {
        const w = actorCompiled.evaluate({ u, v });
        const x = xCompiled.evaluate({ u, v, w });
        const y = yCompiled.evaluate({ u, v, w });
        const z = zCompiled.evaluate({ u, v, w });
        
        // Transform the vertex to Cartesian space
        vertices[i] = x;
        vertices[i + 1] = y;
        vertices[i + 2] = z;
        
        // We store the 'w' value in a custom attribute or just use the z-coord for the shader if we want contours based on w
        // For simplicity in the shader, let's keep the z-coord as the height for lighting, 
        // but we might want contours to follow 'w' lines.
      } catch (e) {
        vertices[i] = 0;
        vertices[i + 1] = 0;
        vertices[i + 2] = 0;
      }
    }
    
    geometry.computeVertexNormals();
    return geometry;
  }, [coordinateMapping, actorFunction, uRange, vRange]);

  return (
    <mesh geometry={mesh}>
      <ContourMaterial />
    </mesh>
  );
};

const CurvilinearGrid = ({ coordinateMapping, uRange, vRange, wRange }: { coordinateMapping: any, uRange: [number, number], vRange: [number, number], wRange: [number, number] }) => {
  const { theme } = useTheme();
  const gridColor = theme === 'dark' ? '#475569' : '#94a3b8';
  
  const lines = useMemo(() => {
    const xCompiled = math.compile(coordinateMapping.x);
    const yCompiled = math.compile(coordinateMapping.y);
    const zCompiled = math.compile(coordinateMapping.z);
    
    const uSteps = 8;
    const vSteps = 8;
    const wSteps = 4;
    const segments = 40;
    
    const lineGeometries = [];
    
    // 1. Lines of constant v and w (varying u)
    for (let k = 0; k <= wSteps; k++) {
      const w = wRange[0] + (wRange[1] - wRange[0]) * (k / wSteps);
      for (let i = 0; i <= vSteps; i++) {
        const v = vRange[0] + (vRange[1] - vRange[0]) * (i / vSteps);
        const points = [];
        for (let j = 0; j <= segments; j++) {
          const u = uRange[0] + (uRange[1] - uRange[0]) * (j / segments);
          try {
            const x = xCompiled.evaluate({ u, v, w });
            const y = yCompiled.evaluate({ u, v, w });
            const z = zCompiled.evaluate({ u, v, w });
            points.push(new THREE.Vector3(x, y, z));
          } catch (e) {}
        }
        if (points.length > 1) lineGeometries.push(new THREE.BufferGeometry().setFromPoints(points));
      }
    }
    
    // 2. Lines of constant u and w (varying v)
    for (let k = 0; k <= wSteps; k++) {
      const w = wRange[0] + (wRange[1] - wRange[0]) * (k / wSteps);
      for (let i = 0; i <= uSteps; i++) {
        const u = uRange[0] + (uRange[1] - uRange[0]) * (i / uSteps);
        const points = [];
        for (let j = 0; j <= segments; j++) {
          const v = vRange[0] + (vRange[1] - vRange[0]) * (j / segments);
          try {
            const x = xCompiled.evaluate({ u, v, w });
            const y = yCompiled.evaluate({ u, v, w });
            const z = zCompiled.evaluate({ u, v, w });
            points.push(new THREE.Vector3(x, y, z));
          } catch (e) {}
        }
        if (points.length > 1) lineGeometries.push(new THREE.BufferGeometry().setFromPoints(points));
      }
    }

    // 3. Lines of constant u and v (varying w)
    for (let i = 0; i <= uSteps; i++) {
      const u = uRange[0] + (uRange[1] - uRange[0]) * (i / uSteps);
      for (let j = 0; j <= vSteps; j++) {
        const v = vRange[0] + (vRange[1] - vRange[0]) * (j / vSteps);
        const points = [];
        for (let k = 0; k <= segments; k++) {
          const w = wRange[0] + (wRange[1] - wRange[0]) * (k / segments);
          try {
            const x = xCompiled.evaluate({ u, v, w });
            const y = yCompiled.evaluate({ u, v, w });
            const z = zCompiled.evaluate({ u, v, w });
            points.push(new THREE.Vector3(x, y, z));
          } catch (e) {}
        }
        if (points.length > 1) lineGeometries.push(new THREE.BufferGeometry().setFromPoints(points));
      }
    }
    
    return lineGeometries;
  }, [coordinateMapping, uRange, vRange, wRange]);

  return (
    <group>
      {lines.map((geo, i) => (
        <primitive 
          key={i} 
          object={new THREE.Line(geo, new THREE.LineBasicMaterial({ 
            color: gridColor, 
            transparent: true, 
            opacity: 0.15 
          }))} 
        />
      ))}
    </group>
  );
};

const GridLabels = ({ coordinateMapping, uRange, vRange, wRange }: { coordinateMapping: any, uRange: [number, number], vRange: [number, number], wRange: [number, number] }) => {
  const { theme } = useTheme();
  const labelColor = theme === 'dark' ? '#94a3b8' : '#475569';
  
  const labels = useMemo(() => {
    const xCompiled = math.compile(coordinateMapping.x);
    const yCompiled = math.compile(coordinateMapping.y);
    const zCompiled = math.compile(coordinateMapping.z);
    
    const labelData: { pos: THREE.Vector3, text: string }[] = [];
    const uSteps = 8;
    const vSteps = 8;
    const wSteps = 4;
    
    // U labels along the vMin, wMin edge
    for (let i = 0; i <= uSteps; i++) {
      const u = uRange[0] + (uRange[1] - uRange[0]) * (i / uSteps);
      try {
        const x = xCompiled.evaluate({ u, v: vRange[0], w: wRange[0] });
        const y = yCompiled.evaluate({ u, v: vRange[0], w: wRange[0] });
        const z = zCompiled.evaluate({ u, v: vRange[0], w: wRange[0] });
        labelData.push({ pos: new THREE.Vector3(x, y, z), text: u.toFixed(1) });
      } catch (e) {}
    }
    
    // V labels along the uMin, wMin edge
    for (let i = 1; i <= vSteps; i++) { // Start from 1 to avoid overlap at origin
      const v = vRange[0] + (vRange[1] - vRange[0]) * (i / vSteps);
      try {
        const x = xCompiled.evaluate({ u: uRange[0], v, w: wRange[0] });
        const y = yCompiled.evaluate({ u: uRange[0], v, w: wRange[0] });
        const z = zCompiled.evaluate({ u: uRange[0], v, w: wRange[0] });
        labelData.push({ pos: new THREE.Vector3(x, y, z), text: v.toFixed(1) });
      } catch (e) {}
    }
    
    // W labels along the uMin, vMin edge
    for (let i = 1; i <= wSteps; i++) { // Start from 1 to avoid overlap at origin
      const w = wRange[0] + (wRange[1] - wRange[0]) * (i / wSteps);
      try {
        const x = xCompiled.evaluate({ u: uRange[0], v: vRange[0], w });
        const y = yCompiled.evaluate({ u: uRange[0], v: vRange[0], w });
        const z = zCompiled.evaluate({ u: uRange[0], v: vRange[0], w });
        labelData.push({ pos: new THREE.Vector3(x, y, z), text: w.toFixed(1) });
      } catch (e) {}
    }
    
    return labelData;
  }, [coordinateMapping, uRange, vRange, wRange]);

  return (
    <group>
      {labels.map((label, i) => (
        <Text
          key={i}
          position={label.pos}
          fontSize={0.25}
          color={labelColor}
          anchorX="center"
          anchorY="middle"
        >
          {label.text}
        </Text>
      ))}
    </group>
  );
};

export interface Graph3DHandle {
  takeScreenshot: () => string | undefined;
}

export const Graph3D = forwardRef<Graph3DHandle, Graph3DProps>(({ 
  coordinateMapping,
  actorFunction,
  uRange, 
  vRange, 
  wRange,
  showAxes = true,
  showGrids = true
}, ref) => {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useImperativeHandle(ref, () => ({
    takeScreenshot: () => {
      if (canvasRef.current) {
        return canvasRef.current.toDataURL('image/png');
      }
      return undefined;
    }
  }));

  const bgColor = theme === 'dark' ? '#0f172a' : '#f8fafc';

  return (
    <div className={`w-full h-[500px] ${theme === 'dark' ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'} rounded-xl overflow-hidden border shadow-2xl relative`}>
      <div className={`absolute top-4 left-4 z-10 ${theme === 'dark' ? 'bg-slate-900/80 border-slate-700 text-slate-400' : 'bg-white/80 border-slate-200 text-slate-500'} backdrop-blur-sm px-3 py-1.5 rounded-lg border text-[10px] uppercase tracking-widest pointer-events-none`}>
        Manifold View
      </div>
      <Canvas 
        ref={canvasRef}
        camera={{ position: [10, 10, 10], fov: 45 }}
        gl={{ preserveDrawingBuffer: true }}
      >
        <color attach="background" args={[bgColor]} />
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} />
        
        <Center>
          <Surface 
            coordinateMapping={coordinateMapping} 
            actorFunction={actorFunction} 
            uRange={uRange} 
            vRange={vRange} 
          />
        </Center>

        {showGrids && (
          <>
            <CurvilinearGrid 
              coordinateMapping={coordinateMapping} 
              uRange={uRange} 
              vRange={vRange} 
              wRange={wRange}
            />
            <GridLabels 
              coordinateMapping={coordinateMapping} 
              uRange={uRange} 
              vRange={vRange} 
              wRange={wRange}
            />
          </>
        )}
        
        {showAxes && (
          <GizmoHelper alignment="bottom-right" margin={[80, 80]}>
            <GizmoViewport axisColors={['#ef4444', '#22c55e', '#3b82f6']} labelColor={theme === 'dark' ? 'white' : '#1e293b'} />
          </GizmoHelper>
        )}

        <OrbitControls makeDefault />
      </Canvas>
    </div>
  );
});

