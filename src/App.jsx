import { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { motion } from 'motion/react';
import {
  Box,
  Sliders,
  RotateCcw,
  Layers,
  Palette,
  Zap,
  MousePointerClick,
  X
} from 'lucide-react';

const COPY = {
  en: {
    badge: 'Three.js + WebGL Interactive Lab',
    title: 'PRISM 3D',
    subtitle: 'Real-time GPU geometry morphing & 2,200-particle field',
    dragHint: 'Drag to orbit · Scroll to zoom · Move cursor for parallax',
    geometryLabel: '3D Geometry',
    shapes: [
      { id: 'torus', label: 'Torus Knot' },
      { id: 'icosa', label: 'Crystal' },
      { id: 'octa', label: 'Octahedron' }
    ],
    surfaceLabel: 'Shader Mode',
    modes: [
      { id: 'hybrid', label: 'Core + Wire' },
      { id: 'wireframe', label: 'Wireframe' },
      { id: 'solid', label: 'Faceted' }
    ],
    paletteLabel: 'Color Spectrum',
    speedLabel: 'Rotation Speed',
    turbulenceLabel: 'Particle Dispersion',
    pulseBtn: 'Pulse',
    resetBtn: 'Reset',
    controlsBtn: 'Controls',
    fpsLabel: 'GPU Render: 60 FPS'
  },
  ru: {
    badge: 'Интерактивная 3D-сцена на Three.js',
    title: 'PRISM 3D',
    subtitle: 'Морфинг 3D-геометрии и облако из 2 200 частиц в реальном времени',
    dragHint: 'Тяни мышью для вращения · Колёсико для зума · Параллакс от курсора',
    geometryLabel: '3D-геометрия',
    shapes: [
      { id: 'torus', label: 'Торус-узел' },
      { id: 'icosa', label: 'Кристалл' },
      { id: 'octa', label: 'Октаэдр' }
    ],
    surfaceLabel: 'Режим сетки',
    modes: [
      { id: 'hybrid', label: 'Ядро + Сетка' },
      { id: 'wireframe', label: 'Каркас' },
      { id: 'solid', label: 'Грани' }
    ],
    paletteLabel: 'Цветовая схема',
    speedLabel: 'Скорость вращения',
    turbulenceLabel: 'Рассеивание частиц',
    pulseBtn: 'Импульс',
    resetBtn: 'Сброс',
    controlsBtn: 'Настройки',
    fpsLabel: 'Рендер GPU: 60 FPS'
  }
};

const PALETTES = [
  {
    id: 'emerald',
    name: 'Cyber Mint',
    primary: '#34d399',
    secondary: '#38bdf8',
    particles: '#6ee7b7',
    swatch: 'from-emerald-400 to-cyan-400'
  },
  {
    id: 'violet',
    name: 'Nebula Pulse',
    primary: '#a78bfa',
    secondary: '#f472b6',
    particles: '#c4b5fd',
    swatch: 'from-violet-400 to-pink-400'
  },
  {
    id: 'amber',
    name: 'Solar Flare',
    primary: '#fbbf24',
    secondary: '#fb7185',
    particles: '#fde68a',
    swatch: 'from-amber-400 to-rose-400'
  }
];

function buildGeometry(shapeId) {
  if (shapeId === 'icosa') {
    return new THREE.IcosahedronGeometry(1.55, 1);
  }
  if (shapeId === 'octa') {
    return new THREE.OctahedronGeometry(1.65, 0);
  }
  return new THREE.TorusKnotGeometry(1.1, 0.35, 140, 20);
}

function getDefaultZoom() {
  return window.innerWidth < 640 ? 7.4 : 5.2;
}

export default function App() {
  const [lang, setLang] = useState('ru');
  const [shape, setShape] = useState('torus');
  const [surfaceMode, setSurfaceMode] = useState('hybrid');
  const [paletteId, setPaletteId] = useState('emerald');
  const [speed, setSpeed] = useState(1.0);
  const [dispersion, setDispersion] = useState(0.35);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  const mountRef = useRef(null);
  const coreMeshRef = useRef(null);
  const wireMeshRef = useRef(null);
  const sceneObjectsRef = useRef(null);

  const paramsRef = useRef({
    speed: 1.0,
    dispersion: 0.35,
    pulseEnergy: 0,
    resetTrigger: false
  });

  const t = COPY[lang];
  const activePalette = PALETTES.find((p) => p.id === paletteId) || PALETTES[0];

  useEffect(() => {
    paramsRef.current.speed = speed;
    paramsRef.current.dispersion = dispersion;
  }, [speed, dispersion]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initialZoom = getDefaultZoom();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.z = initialZoom;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight, false);

    const domEl = renderer.domElement;
    domEl.style.display = 'block';
    domEl.style.width = '100%';
    domEl.style.height = '100%';
    container.appendChild(domEl);

    const ambientLight = new THREE.AmbientLight('#ffffff', 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.PointLight('#34d399', 26, 25);
    keyLight.position.set(4, 4, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight('#38bdf8', 22, 25);
    rimLight.position.set(-4, -3, 3);
    scene.add(rimLight);

    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const initialGeo = buildGeometry('torus');

    const solidMat = new THREE.MeshStandardMaterial({
      color: '#34d399',
      metalness: 0.25,
      roughness: 0.22,
      flatShading: true,
      transparent: true,
      opacity: 0.88
    });

    const wireMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      wireframe: true,
      transparent: true,
      opacity: 0.34
    });

    const coreMesh = new THREE.Mesh(initialGeo, solidMat);
    const wireMesh = new THREE.Mesh(initialGeo, wireMat);
    wireMesh.scale.setScalar(1.03);

    coreGroup.add(coreMesh);
    coreGroup.add(wireMesh);

    coreMeshRef.current = coreMesh;
    wireMeshRef.current = wireMesh;

    const particleCount = 2200;
    const positions = new Float32Array(particleCount * 3);
    const basePositions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const radius = 2.1 + Math.random() * 2.6;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.sin(phi) * Math.sin(theta);
      const z = radius * Math.cos(phi);

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      basePositions[i * 3] = x;
      basePositions[i * 3 + 1] = y;
      basePositions[i * 3 + 2] = z;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.032,
      color: '#6ee7b7',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    sceneObjectsRef.current = {
      keyLight,
      rimLight,
      solidMat,
      wireMat,
      particleMat
    };

    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let targetRotX = 0.25;
    let targetRotY = 0.4;
    let targetZoom = initialZoom;
    let mouseX = 0;
    let mouseY = 0;

    const onPointerDown = (e) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      mouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

      if (!isDragging) return;
      const deltaX = e.clientX - prevX;
      const deltaY = e.clientY - prevY;
      targetRotY += deltaX * 0.008;
      targetRotX += deltaY * 0.008;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onWheel = (e) => {
      e.preventDefault();
      targetZoom = Math.min(9.5, Math.max(3.2, targetZoom + e.deltaY * 0.003));
    };

    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      targetZoom = getDefaultZoom();
    };
    window.addEventListener('resize', onResize);

    let frameId;
    const startTime = performance.now();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = (performance.now() - startTime) * 0.001;
      const { speed: curSpeed, dispersion: curDisp, pulseEnergy, resetTrigger } =
        paramsRef.current;

      if (resetTrigger) {
        targetRotX = 0.25;
        targetRotY = 0.4;
        targetZoom = getDefaultZoom();
        paramsRef.current.resetTrigger = false;
      }

      if (pulseEnergy > 0.001) {
        paramsRef.current.pulseEnergy *= 0.93;
      }

      targetRotY += 0.0035 * curSpeed;
      coreGroup.rotation.y += (targetRotY + mouseX * 0.25 - coreGroup.rotation.y) * 0.07;
      coreGroup.rotation.x += (targetRotX + mouseY * 0.2 - coreGroup.rotation.x) * 0.07;

      const breathScale = 1 + Math.sin(elapsed * 1.8) * 0.03 + pulseEnergy * 0.18;
      coreGroup.scale.setScalar(breathScale);

      camera.position.z += (targetZoom - camera.position.z) * 0.08;

      const posAttr = particleGeo.attributes.position;
      for (let i = 0; i < particleCount; i++) {
        const idx = i * 3;
        const bx = basePositions[idx];
        const by = basePositions[idx + 1];
        const bz = basePositions[idx + 2];

        const wave =
          Math.sin(elapsed * 1.4 + bx * 1.5 + by * 1.2) * (0.12 + curDisp * 0.55) +
          pulseEnergy * 0.95;

        const factor = 1 + wave * 0.25;
        posAttr.array[idx] = bx * factor;
        posAttr.array[idx + 1] = by * factor;
        posAttr.array[idx + 2] = bz * factor;
      }
      posAttr.needsUpdate = true;

      particles.rotation.y = elapsed * 0.06 * curSpeed + mouseX * 0.15;
      particles.rotation.x = mouseY * 0.12;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);

      coreMesh.geometry.dispose();
      solidMat.dispose();
      wireMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
      if (container.contains(domEl)) {
        container.removeChild(domEl);
      }
    };
  }, []);

  useEffect(() => {
    if (!coreMeshRef.current || !wireMeshRef.current) return;
    const newGeo = buildGeometry(shape);
    coreMeshRef.current.geometry.dispose();
    coreMeshRef.current.geometry = newGeo;
    wireMeshRef.current.geometry = newGeo;
  }, [shape]);

  useEffect(() => {
    if (!coreMeshRef.current || !wireMeshRef.current || !sceneObjectsRef.current) return;
    const { solidMat, wireMat } = sceneObjectsRef.current;

    if (surfaceMode === 'wireframe') {
      coreMeshRef.current.visible = false;
      wireMeshRef.current.visible = true;
      wireMat.opacity = 0.78;
    } else if (surfaceMode === 'solid') {
      coreMeshRef.current.visible = true;
      wireMeshRef.current.visible = false;
      solidMat.opacity = 0.96;
    } else {
      coreMeshRef.current.visible = true;
      wireMeshRef.current.visible = true;
      solidMat.opacity = 0.85;
      wireMat.opacity = 0.32;
    }
  }, [surfaceMode]);

  useEffect(() => {
    if (!sceneObjectsRef.current) return;
    const { keyLight, rimLight, solidMat, wireMat, particleMat } = sceneObjectsRef.current;
    keyLight.color.set(activePalette.primary);
    rimLight.color.set(activePalette.secondary);
    solidMat.color.set(activePalette.primary);
    wireMat.color.set(activePalette.secondary);
    particleMat.color.set(activePalette.particles);
  }, [activePalette]);

  const handleShockwave = () => {
    paramsRef.current.pulseEnergy = 1.0;
  };

  const handleResetCamera = () => {
    paramsRef.current.resetTrigger = true;
  };

  return (
    <div className="fixed inset-0 w-full h-full bg-[#06070b] text-stone-100 overflow-hidden select-none">
      {/* Full-Screen WebGL Canvas */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none"
      />

      {/* Top Glass Header */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 pointer-events-none flex items-start justify-between gap-2 p-3 sm:p-7 w-full"
      >
        <div className="pointer-events-auto min-w-0 rounded-2xl border border-white/10 bg-[#0b0d14]/75 backdrop-blur-xl px-3 py-2 sm:px-4 sm:py-3 shadow-2xl">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
            <span className="sm:hidden">Three.js · WebGL</span>
            <span className="hidden sm:inline">{t.badge}</span>
          </div>
          <h1 className="mt-0.5 text-base sm:text-2xl font-black tracking-tight text-white">
            {t.title}
          </h1>
          <p className="hidden sm:block text-xs text-stone-400 mt-0.5">{t.subtitle}</p>
        </div>

        <div className="pointer-events-auto shrink-0 flex items-center gap-2">
          <div className="hidden md:flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0b0d14]/75 backdrop-blur-xl px-3 py-2 text-[11px] font-mono text-emerald-400">
            <span>●</span>
            <span>{t.fpsLabel}</span>
          </div>

          <div className="flex items-center rounded-xl border border-white/10 bg-[#0b0d14]/85 backdrop-blur-xl p-1 text-xs font-bold shadow-xl">
            {['en', 'ru'].map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`rounded-lg px-2.5 py-1 uppercase transition-colors ${
                  lang === code
                    ? 'bg-white/15 text-white'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>
      </motion.header>

      {/* Bottom Hint Pill (Desktop) */}
      <div className="pointer-events-none fixed bottom-5 left-5 z-10 hidden lg:flex items-center gap-2 rounded-xl border border-white/10 bg-[#0b0d14]/70 backdrop-blur-xl px-3.5 py-2 text-xs text-stone-400">
        <MousePointerClick size={14} className="text-emerald-400" />
        <span>{t.dragHint}</span>
      </div>

      {/* Mobile Bottom Action Bar */}
      {!mobilePanelOpen && (
        <div className="sm:hidden fixed bottom-4 left-3 right-3 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={handleShockwave}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-400 active:scale-95 text-slate-950 py-3 px-4 text-xs font-black transition shadow-lg shadow-emerald-500/20"
          >
            <Zap size={14} className="fill-slate-950" />
            <span>{t.pulseBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobilePanelOpen(true)}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#0b0d14]/90 backdrop-blur-xl text-white py-3 px-4 text-xs font-bold shadow-xl"
          >
            <Sliders size={14} className="text-emerald-400" />
            <span>{t.controlsBtn}</span>
          </button>
        </div>
      )}

      {/* Control HUD */}
      <motion.aside
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className={`${
          mobilePanelOpen ? 'block' : 'hidden'
        } sm:block fixed bottom-3 left-3 right-3 sm:left-auto sm:right-6 sm:top-24 sm:bottom-auto sm:w-80 max-h-[70vh] sm:max-h-[calc(100vh-7rem)] overflow-y-auto z-40 rounded-3xl border border-white/10 bg-[#0b0d14]/92 backdrop-blur-xl p-4 sm:p-5 shadow-2xl space-y-4`}
      >
        <div className="flex sm:hidden items-center justify-between pb-2 border-b border-white/10">
          <span className="text-xs font-bold text-white">{t.controlsBtn}</span>
          <button
            type="button"
            onClick={() => setMobilePanelOpen(false)}
            className="h-7 w-7 rounded-lg bg-white/10 flex items-center justify-center text-stone-300"
            aria-label="Close"
          >
            <X size={15} />
          </button>
        </div>

        {/* Geometry Selector */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
            <Box size={13} className="text-emerald-400" />
            <span>{t.geometryLabel}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {t.shapes.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setShape(item.id)}
                className={`rounded-xl py-2 px-2 text-xs font-bold border transition ${
                  shape === item.id
                    ? 'border-emerald-400/50 bg-emerald-400/15 text-white'
                    : 'border-white/10 bg-white/[0.03] text-stone-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Surface Mode Selector */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
            <Layers size={13} className="text-emerald-400" />
            <span>{t.surfaceLabel}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {t.modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSurfaceMode(m.id)}
                className={`rounded-xl py-2 px-2 text-xs font-bold border transition ${
                  surfaceMode === m.id
                    ? 'border-emerald-400/50 bg-emerald-400/15 text-white'
                    : 'border-white/10 bg-white/[0.03] text-stone-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Color Palette Selector */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
            <Palette size={13} className="text-emerald-400" />
            <span>{t.paletteLabel}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {PALETTES.map((pal) => (
              <button
                key={pal.id}
                type="button"
                onClick={() => setPaletteId(pal.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-[11px] font-bold border transition ${
                  paletteId === pal.id
                    ? 'border-white/40 bg-white/10 text-white'
                    : 'border-white/10 bg-white/[0.03] text-stone-400 hover:text-white'
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full bg-gradient-to-r ${pal.swatch}`} />
                <span className="truncate">{pal.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Sliders */}
        <div className="space-y-3 pt-1 border-t border-white/10">
          <div>
            <div className="flex justify-between text-[11px] text-stone-400 mb-1">
              <span className="flex items-center gap-1">
                <Sliders size={12} className="text-emerald-400" />
                {t.speedLabel}
              </span>
              <span className="font-mono text-white">{speed.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0"
              max="3"
              step="0.1"
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-stone-400 mb-1">
              <span>{t.turbulenceLabel}</span>
              <span className="font-mono text-white">{Math.round(dispersion * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1.2"
              step="0.05"
              value={dispersion}
              onChange={(e) => setDispersion(parseFloat(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleShockwave}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 py-2.5 px-3 text-xs font-black transition shadow-lg shadow-emerald-500/20"
          >
            <Zap size={14} className="fill-slate-950" />
            <span>{t.pulseBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleResetCamera}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] hover:bg-white/[0.1] text-stone-200 py-2.5 px-3 text-xs font-bold transition"
          >
            <RotateCcw size={13} />
            <span>{t.resetBtn}</span>
          </button>
        </div>
      </motion.aside>
    </div>
  );
}