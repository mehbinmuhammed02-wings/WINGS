import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { FIG01_DEFAULT_CAMERA } from '../../data/fig01HardwareData';

export default function Fig01StationaryCamera({
  enabled = false,
  focusRequest,
  zoomCommand,
}) {
  const controlsRef = useRef(null);
  const { camera } = useThree();
  const animatingRef = useRef(false);

  const desiredPos = useMemo(
    () => new THREE.Vector3(...FIG01_DEFAULT_CAMERA.position),
    []
  );
  const desiredTarget = useMemo(
    () => new THREE.Vector3(...FIG01_DEFAULT_CAMERA.target),
    []
  );
  const offsetVec = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (!focusRequest || focusRequest.nonce === 0) return;
    desiredPos.set(...focusRequest.position);
    desiredTarget.set(...focusRequest.target);
    animatingRef.current = true;
  }, [focusRequest, desiredPos, desiredTarget]);

  // Smooth button-driven zoom without intercepting normal webpage mouse-wheel scrolling
  useEffect(() => {
    if (!zoomCommand || zoomCommand.nonce === 0 || !controlsRef.current) return;
    const currentTarget = controlsRef.current.target;
    offsetVec.copy(camera.position).sub(currentTarget);
    const currentDist = offsetVec.length();
    const factor = zoomCommand.direction === 'in' ? 0.8 : 1.25;
    const nextDist = THREE.MathUtils.clamp(currentDist * factor, 2.5, 9.4);
    offsetVec.setLength(nextDist);
    desiredTarget.copy(currentTarget);
    desiredPos.copy(currentTarget).add(offsetVec);
    animatingRef.current = true;
  }, [zoomCommand, camera, desiredPos, desiredTarget, offsetVec]);

  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;

    const dt = Math.min(delta, 0.05);
    const rate = 5.5;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.x, rate, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.y, rate, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.z, rate, dt);

    controlsRef.current.target.x = THREE.MathUtils.damp(
      controlsRef.current.target.x,
      desiredTarget.x,
      rate,
      dt
    );
    controlsRef.current.target.y = THREE.MathUtils.damp(
      controlsRef.current.target.y,
      desiredTarget.y,
      rate,
      dt
    );
    controlsRef.current.target.z = THREE.MathUtils.damp(
      controlsRef.current.target.z,
      desiredTarget.z,
      rate,
      dt
    );

    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos) < 0.03 &&
      controlsRef.current.target.distanceTo(desiredTarget) < 0.03
    ) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={enabled}
      autoRotate={false}
      enableDamping
      dampingFactor={0.05}
      rotateSpeed={0.55}
      enableZoom={false}
      enablePan={false}
      minDistance={2.5}
      maxDistance={9.4}
      maxPolarAngle={Math.PI / 2 - 0.06}
      target={FIG01_DEFAULT_CAMERA.target}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}
