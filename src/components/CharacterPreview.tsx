import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CharacterAppearance } from '../game/types';
import { buildCharacterModel } from '../game/models';

export const CharacterPreview: React.FC<{ appearance: CharacterAppearance }> = ({ appearance }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    avatar: THREE.Group | null;
    yaw: number;
    requestRender: () => void;
    isSoftwareGl: boolean;
  } | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2') || c.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const w = mount.clientWidth || 320;
    const h = mount.clientHeight || 380;
    const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 30);
    camera.position.set(0, 1.45, 4.1);
    camera.lookAt(0, 0.95, 0);

    const hemi = new THREE.HemisphereLight('#e4f2ff', '#524432', 1.0);
    const key = new THREE.DirectionalLight('#fff2d4', 2.05);
    key.position.set(3.2, 5.2, 4.4);
    const rim = new THREE.DirectionalLight('#93c2e6', 0.95);
    rim.position.set(-3.2, 2.5, -3.8);
    scene.add(hemi, key, rim);

    const plinthBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.08, 0.18, 28),
      new THREE.MeshStandardMaterial({ color: '#242b34', roughness: 0.78, metalness: 0.22 })
    );
    plinthBase.position.y = -0.1;
    const plinthTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.88, 0.05, 28),
      new THREE.MeshStandardMaterial({ color: '#38414d', roughness: 0.65, metalness: 0.28 })
    );
    plinthTop.position.y = -0.015;
    const goldRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.022, 8, 36),
      new THREE.MeshStandardMaterial({ color: '#d4a34c', roughness: 0.28, metalness: 0.86 })
    );
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = 0.005;
    scene.add(plinthBase, plinthTop, goldRing);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl.fenceSync) {
        frameId = window.setTimeout(cb, 60);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 60);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        if (stateRef.current?.avatar) {
          stateRef.current.avatar.rotation.y = stateRef.current.yaw;
        }
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    stateRef.current = { scene, camera, renderer, avatar: null, yaw: 0.32, requestRender, isSoftwareGl };

    let dragging = false;
    let lastX = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging || !stateRef.current) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      stateRef.current.yaw += dx * 0.012;
      stateRef.current.requestRender();
    };
    const onUp = () => { dragging = false; };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const st = stateRef.current;
    if (!st) return;
    if (st.avatar) {
      st.scene.remove(st.avatar);
    }
    const next = buildCharacterModel(appearance);
    next.rotation.y = st.yaw;
    st.scene.add(next);
    st.avatar = next;
    st.requestRender();
  }, [appearance]);

  return (
    <div className="relative flex flex-col items-center">
      <div
        ref={mountRef}
        className="w-full h-[360px] cursor-grab active:cursor-grabbing rounded-lg border border-white/10 bg-[#141a22]/85"
        aria-label="Rotatable 3D character preview"
      />
      <span className="mt-2 text-xs text-[#9da4ad]">Drag to rotate 3D preview</span>
    </div>
  );
};
