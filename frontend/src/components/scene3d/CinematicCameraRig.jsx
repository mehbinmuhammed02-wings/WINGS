import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  CAMERA_MODES,
  HOUSE_A_ORIGIN,
  toWorld,
} from '../../data/microgridSimulation';

export default function CinematicCameraRig({
  enabled = false,
  cameraMode,
  focusTrigger,
  zoomCommand,
  cameraAction,
  selectedComponent,
  selectedWire,
}) {
  const controlsRef = useRef();
  const { camera } = useThree();
  const transitioningRef = useRef(false);

  const desiredTargetVec = useMemo(() => new THREE.Vector3(...CAMERA_MODES[0].target), []);
  const desiredPosVec = useMemo(() => new THREE.Vector3(...CAMERA_MODES[0].position), []);
  const offsetVec = useMemo(() => new THREE.Vector3(), []);
  const spherical = useMemo(() => new THREE.Spherical(), []);
  const panRight = useMemo(() => new THREE.Vector3(), []);
  const panUp = useMemo(() => new THREE.Vector3(), []);
  const panDelta = useMemo(() => new THREE.Vector3(), []);

  // Glide smoothly ONLY when user explicitly triggers a camera preset, inspection focus, or Reset View
  useEffect(() => {
    if (focusTrigger === 0) return;
    const preset =
      CAMERA_MODES.find((m) => m.id === cameraMode) || CAMERA_MODES[0];

    if (cameraMode === 'component-closeup' && selectedComponent) {
      const worldPt = toWorld(HOUSE_A_ORIGIN, selectedComponent.localPos);
      desiredTargetVec.set(worldPt[0], worldPt[1], worldPt[2]);
      desiredPosVec.set(worldPt[0] + 0.55, worldPt[1] + 0.52, worldPt[2] + 1.25);
    } else if (cameraMode === 'wire-inspect' && selectedWire && selectedWire.points?.length) {
      const midIdx = Math.floor(selectedWire.points.length / 2);
      const midPt = selectedWire.points[midIdx];
      desiredTargetVec.set(midPt[0], midPt[1], midPt[2]);
      desiredPosVec.set(midPt[0] + 0.6, midPt[1] + 2.8, midPt[2] + 3.8);
    } else {
      desiredPosVec.set(...preset.position);
      desiredTargetVec.set(...preset.target);
    }

    transitioningRef.current = true;
  }, [cameraMode, focusTrigger, selectedComponent, selectedWire, desiredPosVec, desiredTargetVec]);

  // Smooth zoom button & Ctrl+wheel dolly without hijacking normal webpage scrolling
  useEffect(() => {
    if (!zoomCommand || zoomCommand.nonce === 0 || !controlsRef.current) return;
    const baseTarget = transitioningRef.current ? desiredTargetVec : controlsRef.current.target;
    const basePos = transitioningRef.current ? desiredPosVec : camera.position;
    offsetVec.copy(basePos).sub(baseTarget);
    const factor = zoomCommand.direction === 'in' ? 0.78 : 1.28;
    const nextDist = THREE.MathUtils.clamp(offsetVec.length() * factor, 1.4, 42);
    offsetVec.setLength(nextDist);
    desiredTargetVec.copy(baseTarget);
    desiredPosVec.copy(baseTarget).add(offsetVec);
    transitioningRef.current = true;
  }, [zoomCommand, camera, desiredPosVec, desiredTargetVec, offsetVec]);

  // Smooth directional UI navigation (Rotate L/R/U/D & Screen-Space Pan L/R/U/D)
  useEffect(() => {
    if (!cameraAction || cameraAction.nonce === 0 || !controlsRef.current) return;
    const action = cameraAction.type;
    const baseTarget = transitioningRef.current ? desiredTargetVec.clone() : controlsRef.current.target.clone();
    const basePos = transitioningRef.current ? desiredPosVec.clone() : camera.position.clone();

    if (action.startsWith('rotate-')) {
      offsetVec.copy(basePos).sub(baseTarget);
      spherical.setFromVector3(offsetVec);
      if (action === 'rotate-left') spherical.theta += 0.34;
      if (action === 'rotate-right') spherical.theta -= 0.34;
      if (action === 'rotate-up') spherical.phi = THREE.MathUtils.clamp(spherical.phi - 0.24, 0.08, Math.PI / 2 - 0.04);
      if (action === 'rotate-down') spherical.phi = THREE.MathUtils.clamp(spherical.phi + 0.24, 0.08, Math.PI / 2 - 0.04);
      offsetVec.setFromSpherical(spherical);
      desiredTargetVec.copy(baseTarget);
      desiredPosVec.copy(baseTarget).add(offsetVec);
      transitioningRef.current = true;
    } else if (action.startsWith('pan-')) {
      const dist = basePos.distanceTo(baseTarget);
      const step = Math.max(0.75, dist * 0.14);
      camera.updateMatrixWorld();
      panRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
      panUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
      panDelta.set(0, 0, 0);
      if (action === 'pan-left') panDelta.addScaledVector(panRight, -step);
      if (action === 'pan-right') panDelta.addScaledVector(panRight, step);
      if (action === 'pan-up') panDelta.addScaledVector(panUp, step);
      if (action === 'pan-down') panDelta.addScaledVector(panUp, -step);
      desiredTargetVec.copy(baseTarget).add(panDelta);
      desiredPosVec.copy(basePos).add(panDelta);
      transitioningRef.current = true;
    }
  }, [cameraAction, camera, desiredPosVec, desiredTargetVec, offsetVec, spherical, panRight, panUp, panDelta]);

  useFrame((_, delta) => {
    if (!transitioningRef.current || !controlsRef.current) return;

    const smooth = Math.min(delta, 0.05);
    const speed = 5.2;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPosVec.x, speed, smooth);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPosVec.y, speed, smooth);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPosVec.z, speed, smooth);

    controlsRef.current.target.x = THREE.MathUtils.damp(
      controlsRef.current.target.x,
      desiredTargetVec.x,
      speed,
      smooth
    );
    controlsRef.current.target.y = THREE.MathUtils.damp(
      controlsRef.current.target.y,
      desiredTargetVec.y,
      speed,
      smooth
    );
    controlsRef.current.target.z = THREE.MathUtils.damp(
      controlsRef.current.target.z,
      desiredTargetVec.z,
      speed,
      smooth
    );

    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPosVec) < 0.04 &&
      controlsRef.current.target.distanceTo(desiredTargetVec) < 0.04
    ) {
      transitioningRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={enabled}
      autoRotate={false}
      enableRotate
      enablePan
      screenSpacePanning
      enableDamping
      dampingFactor={0.052}
      rotateSpeed={0.62}
      panSpeed={0.68}
      enableZoom={false}
      mouseButtons={{
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      }}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
      minDistance={1.4}
      maxDistance={42}
      minPolarAngle={0.06}
      maxPolarAngle={Math.PI / 2 - 0.04}
      target={CAMERA_MODES[0].target}
      onStart={() => {
        transitioningRef.current = false;
      }}
    />
  );
}
