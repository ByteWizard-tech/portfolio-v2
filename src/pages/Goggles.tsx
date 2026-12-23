import { useEffect, useRef } from "react";
import * as THREE from "three";

/* Ski goggles built from primitives. They spin and fly at the camera as the parent scene's --p grows. */
const Goggles = () => {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current!;
    const scene3 = el.closest<HTMLElement>("[data-scene]")!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true });
    } catch {
      return; // no WebGL: the fade to black still works
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.z = 14;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x776655, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(3, 5, 6);
    scene.add(sun);

    const red = new THREE.MeshStandardMaterial({ color: 0xdb0007, roughness: 0.35 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.5 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x0c0b0b, roughness: 0.08, metalness: 0.7 });
    const goggles = new THREE.Group();
    const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      goggles.add(mesh);
      return mesh;
    };

    const visor = new THREE.Shape();
    visor.moveTo(-2.6, 0.5);
    visor.bezierCurveTo(-2.4, 1.5, 2.4, 1.5, 2.6, 0.5);
    visor.bezierCurveTo(2.9, -0.9, 1.6, -1.3, 0.8, -0.9);
    visor.quadraticCurveTo(0, -0.3, -0.8, -0.9);
    visor.bezierCurveTo(-1.6, -1.3, -2.9, -0.9, -2.6, 0.5);
    add(new THREE.ExtrudeGeometry(visor, { depth: 0.5, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 4 }), glass);
    const rim = new THREE.CatmullRomCurve3(visor.getPoints(24).map((p) => new THREE.Vector3(p.x * 1.08, p.y * 1.1, 0.3)), true);
    add(new THREE.TubeGeometry(rim, 160, 0.2, 12, true), red);
    add(new THREE.TorusGeometry(2.8, 0.22, 12, 80, Math.PI), white, 0, 0.2, 0.2).rotation.x = -Math.PI / 2;
    add(new THREE.TorusGeometry(2.8, 0.08, 8, 80, Math.PI), red, 0, 0.45, 0.2).rotation.x = -Math.PI / 2;
    scene.add(goggles);

    let frame = 0;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const loop = () => {
      frame = requestAnimationFrame(loop);
      const p = Number(scene3.style.getPropertyValue("--p"));
      if (p < 0.4 || p > 0.95) return;
      const { clientWidth: w, clientHeight: h } = el;
      if (el.width !== Math.floor(w * renderer.getPixelRatio())) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      const enter = clamp((p - 0.45) / 0.1);
      const spin = clamp((p - 0.5) / 0.3);
      const fly = clamp((p - 0.78) / 0.14);
      goggles.rotation.set(0.2 * Math.sin(spin * Math.PI * 2), spin * Math.PI * 2, 0);
      goggles.position.set(0, (1 - enter) * -8, fly * fly * 13);
      goggles.scale.setScalar(Math.min(1, camera.aspect * 0.9)); // fit phones
      renderer.render(scene, camera);
    };
    loop();
    return () => {
      cancelAnimationFrame(frame);
      scene.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
      [red, white, glass].forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvas} className="goggles" aria-hidden="true" />;
};

export default Goggles;
