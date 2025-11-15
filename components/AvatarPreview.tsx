"use client";

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '../lib/store';

function findMorphTargets(object: THREE.Object3D) {
  const dicts: { mesh: THREE.Mesh; dict: Record<string, number> }[] = [];
  object.traverse((child) => {
    const m = child as THREE.Mesh;
    if (m && (m as any).morphTargetDictionary && (m as any).morphTargetInfluences) {
      dicts.push({ mesh: m, dict: (m as any).morphTargetDictionary });
    }
  });
  return dicts;
}

function setMorphInfluence(mesh: THREE.Mesh, index: number, value: number) {
  const influences = (mesh as any).morphTargetInfluences as number[] | undefined;
  if (!influences) return;
  influences[index] = THREE.MathUtils.clamp(value, 0, 1);
}

function useLipSync({ analyser, emotion }: { analyser: AnalyserNode | null; emotion: string }) {
  const [mouthOpen, setMouthOpen] = useState(0);
  const dataArrayRef = useRef<Uint8Array | null>(null);

  useEffect(() => {
    if (!analyser) return;
    const bufferLength = analyser.frequencyBinCount;
    dataArrayRef.current = new Uint8Array(bufferLength);
    let raf = 0;
    const tick = () => {
      if (!analyser || !dataArrayRef.current) return;
      analyser.getByteTimeDomainData(dataArrayRef.current);
      let sum = 0;
      for (let i = 0; i < dataArrayRef.current.length; i++) {
        const v = (dataArrayRef.current[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / dataArrayRef.current.length);
      const open = THREE.MathUtils.clamp(rms * 6, 0, 1);
      setMouthOpen(open);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [analyser]);

  const emotionWeights = useMemo(() => {
    switch (emotion) {
      case 'happy':
        return { smile: 0.6, browsDown: 0.0, browsUp: 0.2, anger: 0, sad: 0 };
      case 'sad':
        return { smile: 0.0, browsDown: 0.2, browsUp: 0.0, anger: 0, sad: 0.5 };
      case 'angry':
        return { smile: 0.0, browsDown: 0.6, browsUp: 0.0, anger: 0.6, sad: 0 };
      case 'surprised':
        return { smile: 0.1, browsDown: 0.0, browsUp: 0.7, anger: 0, sad: 0 };
      default:
        return { smile: 0.1, browsDown: 0.0, browsUp: 0.1, anger: 0, sad: 0 };
    }
  }, [emotion]);

  return { mouthOpen, emotionWeights };
}

function AvatarModel({ url, analyser, emotion }: { url: string; analyser: AnalyserNode | null; emotion: string }) {
  const group = useRef<THREE.Group>(null);
  const [gltf, setGltf] = useState<THREE.Group | null>(null);
  const [dicts, setDicts] = useState<{ mesh: THREE.Mesh; dict: Record<string, number> }[]>([]);
  const clockRef = useRef(new THREE.Clock());
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const { mouthOpen, emotionWeights } = useLipSync({ analyser, emotion });

  useEffect(() => {
    if (!url) return;
    const loader = new GLTFLoader();
    loader.load(url, (res) => {
      const scene = res.scene as THREE.Group;
      setGltf(scene);
      setDicts(findMorphTargets(scene));
      if (res.animations && res.animations.length > 0) {
        mixerRef.current = new THREE.AnimationMixer(scene);
        const clip = THREE.AnimationClip.findByName(res.animations, 'Idle') || res.animations[0];
        const action = mixerRef.current.clipAction(clip);
        action.play();
      }
    });
  }, [url]);

  useFrame(() => {
    const t = clockRef.current.getElapsedTime();
    if (group.current) {
      group.current.rotation.y = Math.sin(t * 0.2) * 0.2;
      group.current.position.y = Math.sin(t * 0.9) * 0.02;
    }
    if (mixerRef.current) mixerRef.current.update(1 / 60);

    // Apply morphs
    dicts.forEach(({ mesh, dict }) => {
      const keys = Object.keys(dict);
      const idxMouth = dict['mouthOpen'] ?? dict['jawOpen'] ?? dict['viseme_aa'] ?? -1;
      if (idxMouth >= 0) setMorphInfluence(mesh, idxMouth, mouthOpen);
      // simple emotion mapping to common morphs
      if (dict['smile']) setMorphInfluence(mesh, dict['smile'], emotionWeights.smile);
      if (dict['browDownLeft']) setMorphInfluence(mesh, dict['browDownLeft'], emotionWeights.browsDown);
      if (dict['browDownRight']) setMorphInfluence(mesh, dict['browDownRight'], emotionWeights.browsDown);
      if (dict['browInnerUp']) setMorphInfluence(mesh, dict['browInnerUp'], emotionWeights.browsUp);
    });
  });

  return gltf ? <primitive ref={group} object={gltf} position={[0, -1.2, 0]} /> : null;
}

function FitCamera() {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(0, 1.4, 2.2);
  }, [camera]);
  return null;
}

export function AvatarPreview() {
  const { selectedAvatarUrl, analyserNode, emotion, backgroundImage } = useStudioStore(
    useShallow((s) => ({
      selectedAvatarUrl: s.selectedAvatarUrl,
      analyserNode: s.analyserNode,
      emotion: s.emotion,
      backgroundImage: s.backgroundImage,
    }))
  );

  return (
    <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-gray-800 bg-black">
      {backgroundImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={backgroundImage} alt="bg" className="absolute inset-0 w-full h-full object-cover opacity-30" />
      ) : null}
      <Canvas camera={{ fov: 35 }}>
        <color attach="background" args={[0x000000]} />
        <Environment preset="city" />
        <ambientLight intensity={0.6} />
        <directionalLight position={[2, 4, 2]} intensity={1.2} />
        {selectedAvatarUrl ? (
          <AvatarModel url={selectedAvatarUrl} analyser={analyserNode} emotion={emotion} />
        ) : null}
        <FitCamera />
        <OrbitControls enablePan={false} minDistance={1.5} maxDistance={3.2} />
      </Canvas>
    </div>
  );
}
