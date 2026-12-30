import {useEffect, useRef} from 'react';
import {CheckCircle2, Sparkles, ShieldCheck, X, RotateCcw} from 'lucide-react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {useStudioMode} from '../../hooks/useStudioMode';
import type {Language} from '../../types';
import {createArtifactModel, createContactShadowTexture} from './proceduralAssets';
import type {ArtifactDefinition, StageProgressRecord} from './types';

interface ArtifactLabModalProps {
  lang: Language;
  artifact: ArtifactDefinition;
  progress?: StageProgressRecord;
  onClose: () => void;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function ArtifactLabModal({lang, artifact, progress, onClose}: ArtifactLabModalProps) {
  const isAr = lang === 'ar';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const {studioMode} = useStudioMode();

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = studioMode ? 1.48 : 1.26;
    renderer.shadowMap.enabled = false;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));

    const w = Math.max(container.clientWidth, 280);
    const h = Math.max(container.clientHeight, 260);
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(studioMode ? 0x262f42 : 0x1c2536);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const pmremTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = pmremTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 35);
    camera.position.set(1.55, 1.3, 1.85);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.42, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.6;
    controls.minDistance = 1.15;
    controls.maxDistance = 3.8;

    // Bright warm golden museum lighting
    const hemi = new THREE.HemisphereLight(0xfff5dc, 0x5d4b34, 1.2);
    const key = new THREE.DirectionalLight(0xffe7b3, 2.5);
    key.position.set(3.5, 5, 4);
    const rim = new THREE.DirectionalLight(0x88ccff, 0.95);
    rim.position.set(-4, 2.5, -3);
    scene.add(hemi, key, rim);

    const plinthGeo = new THREE.CylinderGeometry(0.68, 0.74, 0.18, 16);
    const plinthMat = new THREE.MeshStandardMaterial({color: 0x3b4454, roughness: 0.55, metalness: 0.25});
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.09;
    scene.add(plinth);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.15, 1.15);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.004;
    scene.add(shadowPlane);

    const maxAniso = Math.min(2, renderer.capabilities.getMaxAnisotropy());
    const model = createArtifactModel(artifact.modelKind, maxAniso);
    scene.add(model);

    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      frameId = requestAnimationFrame(tick);
      if (document.hidden) return;
      controls.update();
      renderer.render(scene, camera);
    };
    frameId = requestAnimationFrame(tick);

    const handleResize = () => {
      if (disposed) return;
      const nw = Math.max(container.clientWidth, 280);
      const nh = Math.max(container.clientHeight, 260);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (m) {
              const std = m as THREE.MeshStandardMaterial;
              std.map?.dispose();
              m.dispose();
            }
          }
        }
      });
      pmremTex.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    };
  }, [artifact.modelKind, studioMode]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b14]/90 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? artifact.name.ar : artifact.name.en}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-amber-400/40 bg-[#101826] text-slate-100 shadow-2xl lg:grid lg:grid-cols-12">
        {/* 3D Golden Museum Viewport */}
        <div className="relative flex min-h-[260px] flex-col bg-[#1b2435] lg:col-span-6 lg:min-h-[460px]">
          <div ref={mountRef} className="h-[260px] w-full flex-1 lg:h-full" />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/50 bg-[#0d141f] px-4 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isAr ? 'اسحب لتدوير المجسم 360°' : 'Drag to rotate 360°'}</span>
            </span>
            {progress?.completed && (
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300 tabular-nums">
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {isAr
                    ? `نُظّفت ${progress.bestCleanPercent}% · السلامة ${progress.bestIntegrity}%`
                    : `${progress.bestCleanPercent}% Cleaned · ${progress.bestIntegrity}% Integrity`}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Artifact Information */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-5 lg:col-span-6 lg:p-6">
          <div className="flex items-start justify-between gap-3 border-b border-slate-700/50 pb-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-amber-300">
                {isAr ? artifact.civilization.ar : artifact.civilization.en}
              </p>
              <h3 className="text-lg font-extrabold text-slate-50 sm:text-xl">
                {isAr ? artifact.name.ar : artifact.name.en}
              </h3>
              <p className="text-xs text-slate-400">
                {isAr ? artifact.era.ar : artifact.era.en}
                <span className="mx-1.5">·</span>
                <span className="tabular-nums">{artifact.dimensions}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق المختبر' : 'Close Lab'}
              className="rounded-lg border border-slate-700/60 p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <dl className="grid grid-cols-1 gap-3 border-b border-slate-700/40 py-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-slate-400">{isAr ? 'المادة' : 'Material'}</dt>
              <dd className="mt-0.5 font-medium text-slate-100">
                {isAr ? artifact.material.ar : artifact.material.en}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">{isAr ? 'الاستخدام المحتمل' : 'Probable Use'}</dt>
              <dd className="mt-0.5 font-medium text-slate-100">
                {isAr ? artifact.probableUse.ar : artifact.probableUse.en}
              </dd>
            </div>
          </dl>

          <div className="space-y-3 py-4 text-xs leading-relaxed">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3.5">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>{isAr ? 'حقيقة علمية موثّقة' : 'Documented Scientific Fact'}</span>
              </div>
              <p className="text-slate-200">
                {isAr ? artifact.scientificFact.ar : artifact.scientificFact.en}
              </p>
            </div>

            <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3.5">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-amber-300">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{isAr ? 'فرضية أثرية قيد النقاش' : 'Archaeological Hypothesis'}</span>
              </div>
              <p className="text-slate-200">
                {isAr ? artifact.archaeologicalHypothesis.ar : artifact.archaeologicalHypothesis.en}
              </p>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-slate-700/60 bg-slate-900/60 p-3 text-slate-300">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              <p>{isAr ? artifact.ethicsNote.ar : artifact.ethicsNote.en}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
