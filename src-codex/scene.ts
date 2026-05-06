import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { sampleColor } from "./colorbrewer";
import type { ColorStats, EncodingConfig, HeightStats, LayoutNode } from "./types";

const FLOOR_SIZE = 160;
const DIRECTORY_ELEVATION = 0.2;
const MIN_BOX_HEIGHT = 0.4;
const MAX_BOX_HEIGHT = 18;
const NEUTRAL_BOX = "#a0a7b4";

function normalize(value: number, min: number, max: number): number {
  if (max <= min) {
    return 0;
  }
  return (value - min) / (max - min);
}

function fileLabel(fullPath: string): string {
  const parts = fullPath.split("/");
  return parts[parts.length - 1] ?? fullPath;
}

export class TreemapScene {
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly rootGroup = new THREE.Group();
  private readonly selectable = new Map<THREE.Object3D, string>();
  private readonly mount: HTMLElement;
  private readonly selectionLabel: HTMLElement;
  private animationFrame = 0;

  constructor(mount: HTMLElement, selectionLabel: HTMLElement) {
    this.mount = mount;
    this.selectionLabel = selectionLabel;

    this.scene.background = new THREE.Color("#f3efe7");
    this.scene.fog = new THREE.Fog("#f3efe7", 170, 300);

    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
    this.camera.position.set(105, 100, 110);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.mount.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(0, 0, 0);

    this.scene.add(this.rootGroup);
    this.scene.add(new THREE.AmbientLight("#fffaf0", 1.8));

    const keyLight = new THREE.DirectionalLight("#fff8df", 2.1);
    keyLight.position.set(80, 120, 50);
    keyLight.castShadow = true;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#b7d7ff", 0.9);
    fillLight.position.set(-90, 60, -70);
    this.scene.add(fillLight);

    const floorGeometry = new THREE.PlaneGeometry(FLOOR_SIZE, FLOOR_SIZE, 20, 20);
    const floorMaterial = new THREE.MeshStandardMaterial({
      color: "#e7dcc8",
      roughness: 0.95,
      metalness: 0.02
    });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const grid = new THREE.GridHelper(FLOOR_SIZE, 20, "#d0c3ae", "#ddd0ba");
    grid.position.y = 0.01;
    this.scene.add(grid);

    this.renderer.domElement.addEventListener("click", this.onClick);
    window.addEventListener("resize", this.onResize);
    this.onResize();
    this.animate();
  }

  dispose(): void {
    cancelAnimationFrame(this.animationFrame);
    this.renderer.domElement.removeEventListener("click", this.onClick);
    window.removeEventListener("resize", this.onResize);
    this.controls.dispose();
    this.renderer.dispose();
  }

  renderLayout(layout: LayoutNode, encodings: EncodingConfig, colorStats: ColorStats, heightStats: HeightStats): void {
    this.rootGroup.clear();
    this.selectable.clear();
    this.selectionLabel.textContent = "Shift+click a module to show its filename.";

    const offsetX = -layout.width / 2;
    const offsetZ = -layout.height / 2;

    for (const child of layout.children) {
      this.addNode(child, encodings, colorStats, heightStats, offsetX, offsetZ);
    }
  }

  private addNode(
    layout: LayoutNode,
    encodings: EncodingConfig,
    colorStats: ColorStats,
    heightStats: HeightStats,
    offsetX: number,
    offsetZ: number
  ): void {
    const centerX = offsetX + layout.x + layout.width / 2;
    const centerZ = offsetZ + layout.y + layout.height / 2;

    if (layout.node.kind === "directory") {
      const frame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(layout.width, DIRECTORY_ELEVATION, layout.height)),
        new THREE.LineBasicMaterial({ color: "#6c6f73" })
      );
      frame.position.set(centerX, DIRECTORY_ELEVATION / 2, centerZ);
      this.rootGroup.add(frame);

      for (const child of layout.children) {
        this.addNode(child, encodings, colorStats, heightStats, offsetX, offsetZ);
      }
      return;
    }

    const normalizedHeight = layout.node.metrics.hasHeight
      ? normalize(layout.node.metrics.height, heightStats.min, heightStats.max)
      : 0;
    const height = layout.node.metrics.hasHeight
      ? MIN_BOX_HEIGHT + normalizedHeight * (MAX_BOX_HEIGHT - MIN_BOX_HEIGHT)
      : MIN_BOX_HEIGHT;

    const color = layout.node.metrics.hasColor
      ? sampleColor(layout.node.metrics.color, colorStats.min, colorStats.max, encodings.colorScheme)
      : NEUTRAL_BOX;

    const geometry = new THREE.BoxGeometry(Math.max(layout.width - 0.6, 0.4), height, Math.max(layout.height - 0.6, 0.4));
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.64,
      metalness: 0.08
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.set(centerX, height / 2, centerZ);
    this.rootGroup.add(mesh);
    this.selectable.set(mesh, fileLabel(layout.node.fullPath));
  }

  private readonly onClick = (event: MouseEvent): void => {
    if (!event.shiftKey) {
      return;
    }

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects([...this.selectable.keys()]);
    if (hits.length === 0) {
      this.selectionLabel.textContent = "No module selected.";
      return;
    }

    const label = this.selectable.get(hits[0].object);
    if (label) {
      this.selectionLabel.textContent = label;
    }
  };

  private readonly onResize = (): void => {
    const width = this.mount.clientWidth;
    const height = this.mount.clientHeight;
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private readonly animate = (): void => {
    this.animationFrame = requestAnimationFrame(this.animate);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };
}
