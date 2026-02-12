'use client';

import { useMemo, useCallback, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrthographicCamera, OrbitControls, Grid } from '@react-three/drei';
import { useStore } from '@/store';
import type { SuggestionAction } from '@forgeflow/schemas';

import { ZoneVolume3D } from './ZoneVolume3D';
import { POIMarker3D } from './POIMarker3D';
import { RouteLine3D } from './RouteLine3D';
import { EnvironmentProps3D } from './EnvironmentProps3D';
import { SuggestionOverlay3D } from './SuggestionOverlay3D';
import { PreviewToolbar } from './PreviewToolbar';

// ---------------------------------------------------------------------------
// Selectors (stable references to avoid re-renders)
// ---------------------------------------------------------------------------

const selectZones = (s: ReturnType<typeof useStore.getState>) => s.zones;
const selectPois = (s: ReturnType<typeof useStore.getState>) => s.pois;
const selectRoutes = (s: ReturnType<typeof useStore.getState>) => s.routes;
const selectBiomes = (s: ReturnType<typeof useStore.getState>) => s.biomes;
const selectSelectedIds = (s: ReturnType<typeof useStore.getState>) => s.selectedIds;
const selectSuggestionPlan = (s: ReturnType<typeof useStore.getState>) => s.suggestionPlan;
const selectSuggestions = (s: ReturnType<typeof useStore.getState>) => s.suggestions;
const selectSelectFn = (s: ReturnType<typeof useStore.getState>) => s.select;
const selectClearSelection = (s: ReturnType<typeof useStore.getState>) => s.clearSelection;

// ---------------------------------------------------------------------------
// 3D Scene (rendered inside Canvas)
// ---------------------------------------------------------------------------

function Scene() {
  const zones = useStore(selectZones);
  const pois = useStore(selectPois);
  const routes = useStore(selectRoutes);
  const biomes = useStore(selectBiomes);
  const selectedIds = useStore(selectSelectedIds);
  const suggestionPlan = useStore(selectSuggestionPlan);
  const suggestionsMap = useStore(selectSuggestions);
  const select = useStore(selectSelectFn);
  const clearSelection = useStore(selectClearSelection);

  const zoneList = useMemo(() => Object.values(zones), [zones]);
  const poiList = useMemo(() => Object.values(pois), [pois]);
  const routeList = useMemo(() => {
    const list = Object.values(routes);
    return list.sort((a, b) => {
      const aB = a.terrainType === 'bridge' ? 1 : 0;
      const bB = b.terrainType === 'bridge' ? 1 : 0;
      return aB - bB;
    });
  }, [routes]);

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  // Gather pending suggestion actions for the 3D overlay
  const pendingSuggestionActions = useMemo<SuggestionAction[]>(() => {
    if (!suggestionPlan) return [];
    return suggestionPlan.actions.filter((a) => {
      const entry = suggestionsMap[a.id];
      return !entry || entry.status === 'pending';
    });
  }, [suggestionPlan, suggestionsMap]);

  const handleSelectZone = useCallback(
    (id: string) => select(id, 'zone'),
    [select],
  );

  const handleSelectPOI = useCallback(
    (id: string) => select(id, 'poi'),
    [select],
  );

  const handleBackgroundClick = useCallback(() => {
    clearSelection();
  }, [clearSelection]);

  return (
    <>
      {/* Camera */}
      <OrthographicCamera makeDefault position={[10, 10, 10]} zoom={50} />

      {/* Controls: allow pan/zoom, limited rotation */}
      <OrbitControls
        enablePan
        enableZoom
        enableRotate
        maxPolarAngle={Math.PI / 2.2}
        minPolarAngle={0.3}
        maxAzimuthAngle={Math.PI / 2}
        minAzimuthAngle={-Math.PI / 2}
        dampingFactor={0.1}
        enableDamping
      />

      {/* Lighting */}
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[8, 12, 6]}
        intensity={0.8}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.1}
        shadow-camera-far={50}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />

      {/* Ground grid */}
      <Grid
        position={[0, -0.01, 0]}
        args={[100, 100]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#374151"
        sectionSize={5}
        sectionThickness={1}
        sectionColor="#4B5563"
        fadeDistance={50}
        fadeStrength={1}
        infiniteGrid
      />

      {/* Click-absorber plane for deselection */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.02, 0]}
        onClick={handleBackgroundClick}
        visible={false}
      >
        <planeGeometry args={[200, 200]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* Environment props (render before zones so they appear underneath) */}
      {zoneList.map((zone) => (
        <EnvironmentProps3D
          key={`env-${zone.id}`}
          zone={zone}
          biome={zone.biomeId ? biomes[zone.biomeId] : undefined}
        />
      ))}

      {/* Zones */}
      {zoneList.map((zone) => (
        <ZoneVolume3D
          key={zone.id}
          zone={zone}
          isSelected={selectedIdSet.has(zone.id)}
          onSelect={handleSelectZone}
        />
      ))}

      {/* POIs */}
      {poiList.map((poi) => (
        <POIMarker3D
          key={poi.id}
          poi={poi}
          isSelected={selectedIdSet.has(poi.id)}
          onSelect={handleSelectPOI}
        />
      ))}

      {/* Routes */}
      {routeList.map((route) => (
        <RouteLine3D key={route.id} route={route} />
      ))}

      {/* AI Suggestion overlays */}
      <SuggestionOverlay3D suggestions={pendingSuggestionActions} pois={pois} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Loading fallback (rendered inside Canvas as a plain mesh)
// ---------------------------------------------------------------------------

function LoadingFallback() {
  return (
    <mesh position={[0, 1, 0]}>
      <boxGeometry args={[0.5, 0.5, 0.5]} />
      <meshStandardMaterial color="#6B7280" wireframe />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Main exported component
// ---------------------------------------------------------------------------

export function Preview3D() {
  return (
    <div className="relative flex h-full w-full">
      {/* Left toolbar */}
      <PreviewToolbar />

      {/* 3D Canvas */}
      <div className="flex-1">
        <Canvas
          gl={{ alpha: true, antialias: true }}
          shadows
          style={{ background: 'transparent' }}
          dpr={[1, 2]}
        >
          <Suspense fallback={<LoadingFallback />}>
            <Scene />
          </Suspense>
        </Canvas>
      </div>
    </div>
  );
}
