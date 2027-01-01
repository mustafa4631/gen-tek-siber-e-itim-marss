import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw, ZoomIn, ZoomOut, Compass } from 'lucide-react';
import districtsRaw from '../data/kahramanmaras-districts.json';
import { DistrictGeo, HighSchool, TrainingSession } from '../types';

interface Kahramanmaras3DMapProps {
  schools: HighSchool[]; // pins to show, follows the list filters
  allSchools: HighSchool[]; // full list, used for the district shares
  trainings: TrainingSession[];
  selectedSchoolId: string | null;
  districtFilter: string;
  onSelectSchool: (schoolId: string) => void;
  onSelectDistrict: (district: string) => void;
}

const DISTRICTS = districtsRaw as DistrictGeo[];

// Topographic elevation & cartographic palette inspired by Kahramanmaraş's real relief
const DISTRICT_STYLE: Record<
  string,
  { height: number; color: string; hoverColor: string; activeColor: string }
> = {
  Nurhak: { height: 0.78, color: '#cbd5c0', hoverColor: '#dde7d2', activeColor: '#fecaca' },
  Göksun: { height: 0.72, color: '#d0d9c8', hoverColor: '#e2eadb', activeColor: '#fecaca' },
  Afşin: { height: 0.64, color: '#d8dfd1', hoverColor: '#e8eee2', activeColor: '#fecaca' },
  Ekinözü: { height: 0.66, color: '#d5ddd0', hoverColor: '#e6ede1', activeColor: '#fecaca' },
  Elbistan: { height: 0.56, color: '#e3e4d7', hoverColor: '#f0f1e6', activeColor: '#fecaca' },
  Çağlayancerit: { height: 0.62, color: '#dadcd0', hoverColor: '#eaECE1', activeColor: '#fecaca' },
  Andırın: { height: 0.54, color: '#d9e2d5', hoverColor: '#e8efe5', activeColor: '#fecaca' },
  Onikişubat: { height: 0.44, color: '#ece7dc', hoverColor: '#f7f3eb', activeColor: '#fee2e2' },
  Dulkadiroğlu: { height: 0.42, color: '#efe9dd', hoverColor: '#faf5ec', activeColor: '#fee2e2' },
  Pazarcık: { height: 0.36, color: '#f2ece1', hoverColor: '#fbf7ef', activeColor: '#fee2e2' },
  Türkoğlu: { height: 0.34, color: '#f4eee4', hoverColor: '#fcf8f2', activeColor: '#fee2e2' },
};

function getDistrictStyle(name: string) {
  return (
    DISTRICT_STYLE[name] ?? {
      height: 0.45,
      color: '#ece7dc',
      hoverColor: '#f7f3eb',
      activeColor: '#fee2e2',
    }
  );
}

// Compute geographic bounding box center once for Kahramanmaraş
function computeProjection() {
  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const d of DISTRICTS) {
    for (const ring of d.rings) {
      for (const [lng, lat] of ring) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
    }
  }

  const centerLng = (minLng + maxLng) / 2;
  const centerLat = (minLat + maxLat) / 2;
  const cosLat = Math.cos((centerLat * Math.PI) / 180);
  const spanLng = (maxLng - minLng) * cosLat;
  const spanLat = maxLat - minLat;
  const scale = 18.5 / Math.max(spanLng, spanLat);

  return {
    projectToShape(lng: number, lat: number): [number, number] {
      const x = (lng - centerLng) * cosLat * scale;
      const y = (lat - centerLat) * scale;
      return [x, y];
    },
    projectToWorld(lng: number, lat: number): [number, number] {
      const x = (lng - centerLng) * cosLat * scale;
      const z = -(lat - centerLat) * scale;
      return [x, z];
    },
  };
}

const PROJECTION = computeProjection();

// Area of a ring south of the line y = limit (ring is clipped at the line, then shoelace)
function areaSouthOf(ring: [number, number][], limit: number): number {
  const clipped: [number, number][] = [];
  ring.forEach(([x1, y1], i) => {
    const [x2, y2] = ring[(i + 1) % ring.length];
    if (y1 <= limit) clipped.push([x1, y1]);
    if (y1 <= limit !== y2 <= limit) {
      clipped.push([x1 + ((limit - y1) / (y2 - y1)) * (x2 - x1), limit]);
    }
  });
  let doubled = 0;
  clipped.forEach(([x1, y1], i) => {
    const [x2, y2] = clipped[(i + 1) % clipped.length];
    doubled += x1 * y2 - x2 * y1;
  });
  return Math.abs(doubled) / 2;
}

// Half width of the red-to-neutral blend, as a share of the district's north-south length
const FILL_BLEND = 0.14;

// World z of the line that leaves `share` (0-1) of the district's area on its south side,
// and how far the colors blend into each other on both sides of that line
function getFillLine(district: DistrictGeo, share: number): { z: number; blend: number } {
  const rings = district.rings.map((ring) =>
    ring.map(([lng, lat]) => PROJECTION.projectToShape(lng, lat))
  );
  const ys = rings.flat().map(([, y]) => y);
  // The margin keeps the bevelled edge fully neutral at 0 and fully red at 1
  const south = Math.min(...ys);
  const north = Math.max(...ys);
  let low = south - 0.05;
  let high = north + 0.05;
  if (share <= 0) return { z: -low, blend: 0 };
  if (share >= 1) return { z: -high, blend: 0 };

  const areaBelow = (y: number) =>
    rings.reduce((sum, ring) => sum + areaSouthOf(ring, y), 0);
  const wanted = areaBelow(high) * share;
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (areaBelow(mid) < wanted) low = mid;
    else high = mid;
  }
  // The blend stays centred on the line and inside the district, so the share reads correctly
  const line = (low + high) / 2;
  const blend = Math.min((north - south) * FILL_BLEND, line - south, north - line);
  return { z: -line, blend };
}

const FILL_COLOR = new THREE.Color('#C4161C');
const FILL_HOVER_COLOR = new THREE.Color('#d92a30');
const FILL_DIMMED_COLOR = new THREE.Color('#d99a9d');

interface DistrictFill {
  lineZ: { value: number };
  blend: { value: number };
  color: { value: THREE.Color };
}

// Paints the part of the district south of the fill line in the fill color
function addDistrictFill(material: THREE.MeshStandardMaterial, fill: DistrictFill) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.fillLineZ = fill.lineZ;
    shader.uniforms.fillBlend = fill.blend;
    shader.uniforms.fillColor = fill.color;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vMapZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMapZ = position.z;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vMapZ;\nuniform float fillLineZ;\nuniform float fillBlend;\nuniform vec3 fillColor;'
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float fillEdge = max(fillBlend, max(fwidth(vMapZ), 1e-5));
        diffuseColor.rgb = mix(
          diffuseColor.rgb,
          fillColor,
          smoothstep(fillLineZ - fillEdge, fillLineZ + fillEdge, vMapZ)
        );`
      );
  };
}

const CAMERA_FOV = 40;
const MAX_CAMERA_DISTANCE = 32;

// Closest view that shows the whole province without cutting off a district.
// Leaves room for the legend at the top of the map.
function getProvinceView(width: number, height: number, topDown: boolean) {
  const dir = new THREE.Vector3(0, topDown ? 20.65 : 16.15, topDown ? 0.8 : 11.5).normalize();
  const up = new THREE.Vector3(0, dir.z, -dir.y);
  const tan = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
  const limitX = tan * (width / height) * 0.97;
  const limitTop = tan * (1 - (2 * 52) / height);
  const limitBottom = tan * (1 - (2 * 8) / height);
  const targetY = 0.35;

  const points = DISTRICTS.flatMap((d) =>
    d.rings.flatMap((ring) =>
      ring.flatMap(([lng, lat]) => {
        const [x, z] = PROJECTION.projectToWorld(lng, lat);
        return [0, getDistrictStyle(d.name).height].map(
          (y) => new THREE.Vector3(x, y - targetY, z)
        );
      })
    )
  );

  // Smallest camera distance at which every border point is inside the view
  const distanceFor = (targetZ: number) =>
    points.reduce((max, { x, y, z }) => {
      const towards = y * dir.y + (z - targetZ) * dir.z;
      const vertical = y * up.y + (z - targetZ) * up.z;
      const needed = Math.max(
        Math.abs(x) / limitX,
        vertical / limitTop,
        -vertical / limitBottom
      );
      return Math.max(max, needed + towards);
    }, 0);

  // That distance has a single minimum over the north-south position, so narrow it down
  let low = -4;
  let high = 4;
  for (let i = 0; i < 30; i++) {
    const a = low + (high - low) / 3;
    const b = high - (high - low) / 3;
    if (distanceFor(a) < distanceFor(b)) high = b;
    else low = a;
  }

  const target = new THREE.Vector3(0, targetY, (low + high) / 2);
  const distance = Math.min(distanceFor(target.z), MAX_CAMERA_DISTANCE);
  return { pos: target.clone().addScaledVector(dir, distance), target };
}

// Closest the camera may get. Pins stand on the schools' exact coordinates, so neighbouring
// schools in the city centre only separate when zoomed in this far.
const MIN_CAMERA_DISTANCE = 1;

// Just above the 0.035 bevel of the district surface, so tiny pins are not buried when zoomed in
const PIN_BASE_OFFSET = 0.036;

// Pins shrink with the camera distance, so they keep a steady size on screen
function getPinScale(cameraDistance: number): number {
  return THREE.MathUtils.clamp(cameraDistance / 15, 0.04, 1.05);
}

// Exact world position of every school, with no shifting
function computeSchoolPositions(
  schools: HighSchool[]
): Map<string, [number, number]> {
  return new Map(
    schools.map((s) => [s.id, PROJECTION.projectToWorld(s.lng, s.lat)])
  );
}

function drawDistrictLabel(sprite: THREE.Sprite, text: string) {
  const texture = sprite.material.map as THREE.CanvasTexture;
  const canvas = texture.image as HTMLCanvasElement;
  const dpr = 2;
  const fontSize = 26;
  const ctx = canvas.getContext('2d')!;
  ctx.font = `700 ${fontSize}px Inter, -apple-system, sans-serif`;
  const metrics = ctx.measureText(text);
  const padX = 20;
  const padY = 12;
  const w = Math.ceil(metrics.width + padX * 2);
  const h = fontSize + padY * 2;

  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);

  // Subtle dark pill background for crisp legibility
  ctx.fillStyle = 'rgba(24, 24, 27, 0.72)';
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, h / 2);
  ctx.fill();

  ctx.font = `700 ${fontSize}px Inter, -apple-system, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 1);

  // The canvas size follows the text, so the old GPU texture cannot be reused
  texture.dispose();
  texture.needsUpdate = true;

  const worldScale = 0.0085;
  sprite.scale.set(w * worldScale, h * worldScale, 1);
  sprite.userData.baseScaleX = w * worldScale;
  sprite.userData.baseScaleY = h * worldScale;
}

function createDistrictLabelSprite(text: string): {
  sprite: THREE.Sprite;
  texture: THREE.CanvasTexture;
  material: THREE.SpriteMaterial;
} {
  const texture = new THREE.CanvasTexture(document.createElement('canvas'));
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });

  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 10;
  drawDistrictLabel(sprite, text);

  return { sprite, texture, material };
}

export const Kahramanmaras3DMap: React.FC<Kahramanmaras3DMapProps> = ({
  schools,
  allSchools,
  trainings,
  selectedSchoolId,
  districtFilter,
  onSelectSchool,
  onSelectDistrict,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const onSelectSchoolRef = useRef(onSelectSchool);
  const onSelectDistrictRef = useRef(onSelectDistrict);
  const districtFilterRef = useRef(districtFilter);
  const selectedSchoolIdRef = useRef(selectedSchoolId);
  onSelectSchoolRef.current = onSelectSchool;
  onSelectDistrictRef.current = onSelectDistrict;
  districtFilterRef.current = districtFilter;
  selectedSchoolIdRef.current = selectedSchoolId;

  const [hoveredSchool, setHoveredSchool] = useState<{
    school: HighSchool;
    overlapCount: number;
    x: number;
    y: number;
  } | null>(null);

  const [hoveredDistrict, setHoveredDistrict] = useState<string | null>(null);
  const [isTopDown, setIsTopDown] = useState(false);
  const hoveredDistrictRef = useRef<string | null>(null);

  const trainingBySchoolId = useMemo(() => {
    const map = new Map<string, TrainingSession>();
    for (const t of trainings) {
      map.set(t.schoolId, t);
    }
    return map;
  }, [trainings]);

  // Live school counts per district. A school with several trainings counts once.
  const districtCounts = useMemo(() => {
    const counts = new Map<string, { trained: number; total: number }>();
    for (const s of allSchools) {
      const count = counts.get(s.district) ?? { trained: 0, total: 0 };
      count.total += 1;
      if (trainingBySchoolId.has(s.id)) count.trained += 1;
      counts.set(s.district, count);
    }
    return counts;
  }, [allSchools, trainingBySchoolId]);

  // Instance-index -> school mapping for fast raycasting
  const plannedListRef = useRef<HighSchool[]>([]);
  const trainedListRef = useRef<HighSchool[]>([]);

  // Multi-part InstancedMeshes for sleek 3D pins (stem + pinhead)
  const plannedStemRef = useRef<THREE.InstancedMesh | null>(null);
  const plannedHeadRef = useRef<THREE.InstancedMesh | null>(null);
  const trainedStemRef = useRef<THREE.InstancedMesh | null>(null);
  const trainedHeadRef = useRef<THREE.InstancedMesh | null>(null);
  const trainedOutlineRef = useRef<THREE.InstancedMesh | null>(null);

  const districtGroupsRef = useRef<
    Map<
      string,
      {
        group: THREE.Group;
        mesh: THREE.Mesh;
        label: THREE.Sprite;
        centroidWorld: [number, number];
        targetY: number;
        baseColor: THREE.Color;
        hoverColor: THREE.Color;
        activeColor: THREE.Color;
        dimmedColor: THREE.Color;
        fill: DistrictFill;
        targetFill: { z: number; blend: number };
      }
    >
  >(new Map());

  const selectRingRef = useRef<THREE.Mesh | null>(null);
  const worldPositionsRef = useRef<Map<string, [number, number]>>(new Map());
  const pinScaleRef = useRef<number>(1);
  const cameraGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
  } | null>(null);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e8eef5');
    scene.fog = new THREE.Fog('#e8eef5', 30, 58);

    // North-up angled 3D architectural camera (no spinning left/right)
    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, width / height, 0.1, 120);
    const provinceView = getProvinceView(width, height, false);
    camera.position.copy(provinceView.pos);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Pan & Zoom only — rotation disabled as requested
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableRotate = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.screenSpacePanning = false;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
    controls.minDistance = MIN_CAMERA_DISTANCE;
    controls.maxDistance = MAX_CAMERA_DISTANCE;
    controls.target.copy(provinceView.target);
    controls.update();
    controlsRef.current = controls;

    // Warm studio & relief lighting
    const hemiLight = new THREE.HemisphereLight('#ffffff', '#cbd5e1', 0.95);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight('#fffbeb', 1.15);
    dirLight.position.set(10, 20, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 48;
    const d = 14;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    // Subtle ground plane
    const groundGeo = new THREE.PlaneGeometry(60, 60);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#dfe7f0',
      roughness: 0.95,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.y = -0.01;
    ground.receiveShadow = true;
    scene.add(ground);

    const disposables: Array<{ dispose: () => void }> = [groundGeo, groundMat];

    // Build 11 Kahramanmaraş districts with topographic elevation & labels
    const mapRoot = new THREE.Group();
    const borderMat = new THREE.LineBasicMaterial({
      color: '#64748b',
      transparent: true,
      opacity: 0.55,
    });
    disposables.push(borderMat);

    const districtPickMeshes: THREE.Mesh[] = [];

    DISTRICTS.forEach((dist) => {
      const style = getDistrictStyle(dist.name);
      const shapes: THREE.Shape[] = [];
      for (const ring of dist.rings) {
        if (ring.length < 4) continue;
        const shape = new THREE.Shape();
        ring.forEach(([lng, lat], idx) => {
          const [sx, sy] = PROJECTION.projectToShape(lng, lat);
          if (idx === 0) shape.moveTo(sx, sy);
          else shape.lineTo(sx, sy);
        });
        shapes.push(shape);
      }
      if (shapes.length === 0) return;

      const geo = new THREE.ExtrudeGeometry(shapes, {
        depth: style.height,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.025,
        bevelSegments: 2,
      });
      geo.rotateX(-Math.PI / 2);

      const baseColor = new THREE.Color(style.color);
      const mat = new THREE.MeshStandardMaterial({
        color: baseColor.clone(),
        roughness: 0.72,
        metalness: 0.05,
      });
      const emptyFill = getFillLine(dist, 0);
      const fill: DistrictFill = {
        lineZ: { value: emptyFill.z },
        blend: { value: emptyFill.blend },
        color: { value: FILL_COLOR.clone() },
      };
      addDistrictFill(mat, fill);

      // Architectural dark plinth base under each district for crisp relief depth
      const plinthGeo = new THREE.ExtrudeGeometry(shapes, {
        depth: 0.12,
        bevelEnabled: false,
      });
      plinthGeo.rotateX(-Math.PI / 2);
      const plinthMat = new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.85,
        metalness: 0.1,
      });
      const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
      plinthMesh.position.y = -0.11;
      plinthMesh.receiveShadow = true;

      const dGroup = new THREE.Group();
      dGroup.add(plinthMesh);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.districtName = dist.name;
      dGroup.add(mesh);
      districtPickMeshes.push(mesh);

      const edges = new THREE.EdgesGeometry(geo, 22);
      const line = new THREE.LineSegments(edges, borderMat);
      dGroup.add(line);

      // District name sprite positioned on top of district centroid
      const [lx, lz] = PROJECTION.projectToWorld(
        dist.centroid[0],
        dist.centroid[1]
      );
      const label = createDistrictLabelSprite(dist.name.toLocaleUpperCase('tr-TR'));
      label.sprite.position.set(lx, style.height + 0.18, lz);
      dGroup.add(label.sprite);

      mapRoot.add(dGroup);
      districtGroupsRef.current.set(dist.name, {
        group: dGroup,
        mesh,
        label: label.sprite,
        centroidWorld: [lx, lz],
        targetY: 0,
        baseColor,
        hoverColor: new THREE.Color(style.hoverColor),
        activeColor: new THREE.Color(style.activeColor),
        dimmedColor: new THREE.Color('#cbd5e1'),
        fill,
        targetFill: emptyFill,
      });

      disposables.push(geo, mat, plinthGeo, plinthMat, edges, label.texture, label.material);
    });
    scene.add(mapRoot);

    // Sleek 3D Pin Geometries (Stem + Spherical/Diamond Head) — proportioned for Kahramanmaras scale
    const plannedStemGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.17, 8);
    plannedStemGeo.translate(0, 0.085, 0);
    const plannedStemMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.4,
      metalness: 0.5,
    });
    const plannedStem = new THREE.InstancedMesh(plannedStemGeo, plannedStemMat, 300);
    plannedStem.count = 0;
    scene.add(plannedStem);
    plannedStemRef.current = plannedStem;

    const plannedHeadGeo = new THREE.SphereGeometry(0.052, 12, 12);
    plannedHeadGeo.translate(0, 0.19, 0);
    const plannedHeadMat = new THREE.MeshStandardMaterial({
      color: '#414042',
      roughness: 0.3,
      metalness: 0.25,
    });
    const plannedHead = new THREE.InstancedMesh(plannedHeadGeo, plannedHeadMat, 300);
    plannedHead.castShadow = true;
    plannedHead.count = 0;
    scene.add(plannedHead);
    plannedHeadRef.current = plannedHead;

    // Trained School Beacon (GençTek Red #C4161C stem + diamond octahedron head)
    const trainedStemGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.34, 10);
    trainedStemGeo.translate(0, 0.17, 0);
    const trainedStemMat = new THREE.MeshStandardMaterial({
      color: '#991b1b',
      roughness: 0.35,
      metalness: 0.4,
    });
    const trainedStem = new THREE.InstancedMesh(trainedStemGeo, trainedStemMat, 300);
    trainedStem.count = 0;
    scene.add(trainedStem);
    trainedStemRef.current = trainedStem;

    const trainedHeadGeo = new THREE.OctahedronGeometry(0.085, 0);
    trainedHeadGeo.translate(0, 0.39, 0);
    const trainedHeadMat = new THREE.MeshStandardMaterial({
      color: '#C4161C',
      emissive: '#C4161C',
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.2,
    });
    const trainedHead = new THREE.InstancedMesh(trainedHeadGeo, trainedHeadMat, 300);
    trainedHead.castShadow = true;
    trainedHead.count = 0;
    scene.add(trainedHead);
    trainedHeadRef.current = trainedHead;

    // White outline, so the red heads stay visible on the red part of a district
    const trainedOutlineGeo = new THREE.OctahedronGeometry(0.115, 0);
    trainedOutlineGeo.translate(0, 0.39, 0);
    const trainedOutlineMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      side: THREE.BackSide,
    });
    const trainedOutline = new THREE.InstancedMesh(trainedOutlineGeo, trainedOutlineMat, 300);
    trainedOutline.instanceMatrix = trainedHead.instanceMatrix;
    trainedOutline.frustumCulled = false;
    trainedOutline.count = 0;
    scene.add(trainedOutline);
    trainedOutlineRef.current = trainedOutline;

    disposables.push(
      trainedOutlineGeo,
      trainedOutlineMat,
      plannedStemGeo,
      plannedStemMat,
      plannedHeadGeo,
      plannedHeadMat,
      trainedStemGeo,
      trainedStemMat,
      trainedHeadGeo,
      trainedHeadMat
    );

    // Selected school pulsing ring
    const ringGeo = new THREE.RingGeometry(0.14, 0.22, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#18181b', // visible on both the red and the neutral part of a district
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const selectRing = new THREE.Mesh(ringGeo, ringMat);
    selectRing.visible = false;
    scene.add(selectRing);
    selectRingRef.current = selectRing;
    disposables.push(ringGeo, ringMat);

    // Raycasting for schools AND districts
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastMoveTime = 0;

    const raycastScene = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const schoolTargets: THREE.Object3D[] = [];
      if (trainedHead.count > 0) schoolTargets.push(trainedHead);
      if (plannedHead.count > 0) schoolTargets.push(plannedHead);

      if (schoolTargets.length > 0) {
        const sHits = raycaster.intersectObjects(schoolTargets, false);
        // Pins of neighbouring schools can overlap, so collect every school under the pointer
        const hitSchools = new Set<HighSchool>();
        for (const hit of sHits) {
          if (hit.instanceId === undefined) continue;
          const school =
            hit.object === trainedHead
              ? trainedListRef.current[hit.instanceId]
              : plannedListRef.current[hit.instanceId];
          if (school) hitSchools.add(school);
        }
        if (hitSchools.size > 0) {
          return { type: 'school' as const, schools: [...hitSchools] };
        }
      }

      const dHits = raycaster.intersectObjects(districtPickMeshes, false);
      if (dHits.length > 0) {
        const name = dHits[0].object.userData.districtName as string;
        if (name) return { type: 'district' as const, districtName: name };
      }

      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      cameraGoalRef.current = null;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const hit = raycastScene(e.clientX, e.clientY);
      if (!hit) return;
      if (hit.type === 'school') {
        // Clicking the same spot again moves on to the next overlapping school
        const current = hit.schools.findIndex(
          (s) => s.id === selectedSchoolIdRef.current
        );
        onSelectSchoolRef.current(hit.schools[(current + 1) % hit.schools.length].id);
      } else if (hit.type === 'district') {
        const next =
          districtFilterRef.current === hit.districtName
            ? 'Tümü'
            : hit.districtName;
        onSelectDistrictRef.current(next);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveTime < 30) return;
      lastMoveTime = now;

      const hit = raycastScene(e.clientX, e.clientY);
      const rect = container.getBoundingClientRect();

      if (hit?.type === 'school') {
        renderer.domElement.style.cursor = 'pointer';
        setHoveredSchool({
          school: hit.schools[0],
          overlapCount: hit.schools.length - 1,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
        if (hoveredDistrictRef.current !== hit.schools[0].district) {
          hoveredDistrictRef.current = hit.schools[0].district;
          setHoveredDistrict(hit.schools[0].district);
        }
      } else if (hit?.type === 'district') {
        renderer.domElement.style.cursor = 'pointer';
        setHoveredSchool(null);
        if (hoveredDistrictRef.current !== hit.districtName) {
          hoveredDistrictRef.current = hit.districtName;
          setHoveredDistrict(hit.districtName);
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredSchool(null);
        if (hoveredDistrictRef.current !== null) {
          hoveredDistrictRef.current = null;
          setHoveredDistrict(null);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = entry.contentRect.width;
      const h = entry.contentRect.height;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let animId = 0;
    const clock = new THREE.Clock();
    const dummy = new THREE.Object3D();
    const animate = () => {
      animId = requestAnimationFrame(animate);

      // Smooth fly-to when a district is clicked
      if (cameraGoalRef.current) {
        camera.position.lerp(cameraGoalRef.current.pos, 0.1);
        controls.target.lerp(cameraGoalRef.current.target, 0.1);
        if (camera.position.distanceTo(cameraGoalRef.current.pos) < 0.05) {
          cameraGoalRef.current = null;
        }
      }

      controls.update();

      // Adaptive label & pin scaling based on camera distance so close schools separate when zooming in
      const camDist = camera.position.distanceTo(controls.target);
      const labelFactor = THREE.MathUtils.clamp(camDist / 18, 0.38, 1.05);
      const labelOpacity = THREE.MathUtils.clamp((camDist - 6.5) / 5, 0.35, 0.95);
      const nextPinScale = getPinScale(camDist);

      if (Math.abs(nextPinScale / pinScaleRef.current - 1) > 0.015) {
        pinScaleRef.current = nextPinScale;
        const posMap = worldPositionsRef.current;
        const activeD = districtFilterRef.current;

        plannedListRef.current.forEach((s, idx) => {
          const pos = posMap.get(s.id);
          if (!pos) return;
          const baseH = getDistrictStyle(s.district).height;
          const lift = activeD === s.district ? 0.16 : 0;
          dummy.position.set(pos[0], baseH + PIN_BASE_OFFSET + lift, pos[1]);
          dummy.scale.setScalar(nextPinScale);
          dummy.updateMatrix();
          plannedStem.setMatrixAt(idx, dummy.matrix);
          plannedHead.setMatrixAt(idx, dummy.matrix);
        });
        if (plannedStem.count > 0) {
          plannedStem.instanceMatrix.needsUpdate = true;
          plannedHead.instanceMatrix.needsUpdate = true;
          plannedStem.computeBoundingSphere();
          plannedHead.computeBoundingSphere();
        }

        trainedListRef.current.forEach((s, idx) => {
          const pos = posMap.get(s.id);
          if (!pos) return;
          const baseH = getDistrictStyle(s.district).height;
          const lift = activeD === s.district ? 0.16 : 0;
          dummy.position.set(pos[0], baseH + PIN_BASE_OFFSET + lift, pos[1]);
          dummy.scale.setScalar(nextPinScale);
          dummy.updateMatrix();
          trainedStem.setMatrixAt(idx, dummy.matrix);
          trainedHead.setMatrixAt(idx, dummy.matrix);
        });
        if (trainedStem.count > 0) {
          trainedStem.instanceMatrix.needsUpdate = true;
          trainedHead.instanceMatrix.needsUpdate = true;
          trainedStem.computeBoundingSphere();
          trainedHead.computeBoundingSphere();
        }
      }

      // Smooth district hover/active elevation & color transitions
      const activeD = districtFilterRef.current;
      const hoverD = hoveredDistrictRef.current;

      districtGroupsRef.current.forEach((entry, name) => {
        const isActive = activeD !== 'Tümü' && name === activeD;
        const isHover = name === hoverD;
        const isDimmed = activeD !== 'Tümü' && name !== activeD;

        // Hover lift shrinks with the pins, otherwise the raised surface would cover them up close
        entry.targetY = isActive ? 0.16 : isHover ? 0.08 * pinScaleRef.current : 0;
        entry.group.position.y += (entry.targetY - entry.group.position.y) * 0.16;

        const targetColor = isActive
          ? entry.activeColor
          : isHover
            ? entry.hoverColor
            : isDimmed
              ? entry.dimmedColor
              : entry.baseColor;
        const mat = entry.mesh.material as THREE.MeshStandardMaterial;
        mat.color.lerp(targetColor, 0.14);

        entry.fill.color.value.lerp(
          isDimmed ? FILL_DIMMED_COLOR : isHover && !isActive ? FILL_HOVER_COLOR : FILL_COLOR,
          0.14
        );
        entry.fill.lineZ.value += (entry.targetFill.z - entry.fill.lineZ.value) * 0.1;
        entry.fill.blend.value += (entry.targetFill.blend - entry.fill.blend.value) * 0.1;

        const bx = (entry.label.userData.baseScaleX as number) || 1.2;
        const by = (entry.label.userData.baseScaleY as number) || 0.3;
        entry.label.scale.set(bx * labelFactor, by * labelFactor, 1);
        (entry.label.material as THREE.SpriteMaterial).opacity = isDimmed
          ? 0.45
          : labelOpacity;
      });

      if (selectRing.visible) {
        const s = 1 + Math.sin(clock.getElapsedTime() * 4.5) * 0.18;
        selectRing.scale.setScalar(s * pinScaleRef.current);
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      controls.dispose();
      disposables.forEach((dObj) => dObj.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      districtGroupsRef.current.clear();
    };
  }, []);

  // Sync InstancedMesh transforms at the exact school positions
  useEffect(() => {
    const pStem = plannedStemRef.current;
    const pHead = plannedHeadRef.current;
    const tStem = trainedStemRef.current;
    const tHead = trainedHeadRef.current;
    if (!pStem || !pHead || !tStem || !tHead) return;

    const posMap = computeSchoolPositions(schools);
    worldPositionsRef.current = posMap;

    const planned: HighSchool[] = [];
    const trained: HighSchool[] = [];

    for (const s of schools) {
      if (trainingBySchoolId.has(s.id)) trained.push(s);
      else planned.push(s);
    }

    plannedListRef.current = planned;
    trainedListRef.current = trained;

    const dummy = new THREE.Object3D();
    const scale = pinScaleRef.current;

    planned.forEach((s, idx) => {
      const [wx, wz] = posMap.get(s.id) ?? PROJECTION.projectToWorld(s.lng, s.lat);
      const baseH = getDistrictStyle(s.district).height;
      const lift = districtFilter === s.district ? 0.16 : 0;
      dummy.position.set(wx, baseH + PIN_BASE_OFFSET + lift, wz);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      pStem.setMatrixAt(idx, dummy.matrix);
      pHead.setMatrixAt(idx, dummy.matrix);
    });
    pStem.count = Math.min(planned.length, 300);
    pHead.count = pStem.count;
    pStem.instanceMatrix.needsUpdate = true;
    pHead.instanceMatrix.needsUpdate = true;
    pStem.computeBoundingSphere();
    pHead.computeBoundingSphere();

    trained.forEach((s, idx) => {
      const [wx, wz] = posMap.get(s.id) ?? PROJECTION.projectToWorld(s.lng, s.lat);
      const baseH = getDistrictStyle(s.district).height;
      const lift = districtFilter === s.district ? 0.16 : 0;
      dummy.position.set(wx, baseH + PIN_BASE_OFFSET + lift, wz);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      tStem.setMatrixAt(idx, dummy.matrix);
      tHead.setMatrixAt(idx, dummy.matrix);
    });
    tStem.count = Math.min(trained.length, 300);
    tHead.count = tStem.count;
    if (trainedOutlineRef.current) trainedOutlineRef.current.count = tStem.count;
    tStem.instanceMatrix.needsUpdate = true;
    tHead.instanceMatrix.needsUpdate = true;
    tStem.computeBoundingSphere();
    tHead.computeBoundingSphere();
  }, [schools, trainingBySchoolId, districtFilter]);

  // Sync each district's red share and label count with the trainings and the school list
  useEffect(() => {
    for (const dist of DISTRICTS) {
      const entry = districtGroupsRef.current.get(dist.name);
      if (!entry) continue;
      const { trained, total } = districtCounts.get(dist.name) ?? { trained: 0, total: 0 };
      entry.targetFill = getFillLine(dist, total > 0 ? trained / total : 0);
      drawDistrictLabel(
        entry.label,
        `${dist.name.toLocaleUpperCase('tr-TR')} ${trained}/${total}`
      );
    }
  }, [districtCounts]);

  const showProvince = (topDown: boolean) => {
    const container = mountRef.current;
    if (!container) return;
    cameraGoalRef.current = getProvinceView(
      container.clientWidth || 800,
      container.clientHeight || 540,
      topDown
    );
  };

  // Smoothly zoom/pan camera to selected district (or reset to full province on 'Tümü')
  useEffect(() => {
    if (districtFilter === 'Tümü') {
      showProvince(false);
      return;
    }
    const entry = districtGroupsRef.current.get(districtFilter);
    if (!entry) return;
    const [cx, cz] = entry.centroidWorld;
    const isDenseCity =
      districtFilter === 'Onikişubat' || districtFilter === 'Dulkadiroğlu';
    const dy = isDenseCity ? 8.2 : 10.5;
    const dz = isDenseCity ? 5.8 : 7.5;
    cameraGoalRef.current = {
      pos: new THREE.Vector3(cx, dy, cz + dz),
      target: new THREE.Vector3(cx, 0.4, cz),
    };
  }, [districtFilter]);

  // Update selected school ring and smoothly focus camera on the selected school
  useEffect(() => {
    const ring = selectRingRef.current;
    if (!ring) return;
    if (!selectedSchoolId) {
      ring.visible = false;
      return;
    }
    const found = schools.find((s) => s.id === selectedSchoolId);
    if (!found) {
      ring.visible = false;
      return;
    }
    const [wx, wz] =
      worldPositionsRef.current.get(found.id) ??
      PROJECTION.projectToWorld(found.lng, found.lat);
    const baseH = getDistrictStyle(found.district).height;
    const lift = districtFilter === found.district ? 0.16 : 0;
    ring.position.set(wx, baseH + PIN_BASE_OFFSET + 0.004 + lift, wz);
    ring.visible = true;

    const dy = isTopDown ? 3 : 2.45;
    const dz = isTopDown ? 0.17 : 1.75;
    cameraGoalRef.current = {
      pos: new THREE.Vector3(wx, dy, wz + dz),
      target: new THREE.Vector3(wx, baseH + lift, wz),
    };
  }, [selectedSchoolId, schools, districtFilter, isTopDown]);

  const handleResetCamera = () => showProvince(isTopDown);

  const handleZoom = (factor: number) => {
    if (!cameraRef.current || !controlsRef.current) return;
    const cam = cameraRef.current;
    const tgt = controlsRef.current.target;
    const offset = cam.position.clone().sub(tgt).multiplyScalar(factor);
    const len = offset.length();
    if (len < MIN_CAMERA_DISTANCE || len > MAX_CAMERA_DISTANCE) return;
    cameraGoalRef.current = {
      pos: tgt.clone().add(offset),
      target: tgt.clone(),
    };
  };

  const handleToggleTopDown = () => {
    if (!controlsRef.current || !cameraRef.current) return;
    const next = !isTopDown;
    setIsTopDown(next);
    const tgt = controlsRef.current.target.clone();
    const dist = cameraRef.current.position.distanceTo(tgt);
    if (next) {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(tgt.x, Math.max(dist, 10), tgt.z + 0.8),
        target: tgt,
      };
    } else {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(
          tgt.x,
          Math.max(dist * 0.82, 8),
          tgt.z + Math.max(dist * 0.58, 5.5)
        ),
        target: tgt,
      };
    }
  };

  const hoveredTraining = hoveredSchool
    ? trainingBySchoolId.get(hoveredSchool.school.id)
    : undefined;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#e8eef5] shadow-sm">
      <div ref={mountRef} className="h-full w-full" />

      {/* Top-left 3D Map Legend */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/90 bg-white/92 px-3 py-2 text-[11px] font-semibold text-slate-700 shadow-xs backdrop-blur-xs">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rotate-45 bg-[#C4161C]" />
          Eğitim Tamamlandı
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#414042]" />
          Eğitim Planlanıyor
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 border border-slate-400 bg-linear-to-t from-[#C4161C] from-50% to-[#ece7dc] to-50%" />
          Kırmızı Alan: Eğitim Alan Okul Oranı
        </span>
        <span className="hidden text-slate-400 sm:inline">
          · İlçeye Tıkla: Filtrele | Sürükle: Kaydır | Tekerlek: Yakınlaş
        </span>
      </div>

      {/* Top-right Hovered District Badge */}
      {hoveredDistrict && (
        <div className="pointer-events-none absolute top-3 right-3 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-xs font-bold text-[#18181b] shadow-sm backdrop-blur-xs">
          {hoveredDistrict}
          <span className="ml-1.5 font-medium text-slate-500">
            ({districtFilter === hoveredDistrict ? 'Tümünü göster' : 'Okulları gör'})
          </span>
        </div>
      )}

      {/* Bottom-right Map Toolbar */}
      <div className="absolute right-3 bottom-3 flex items-center gap-1.5">
        <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white/95 shadow-sm backdrop-blur-xs">
          <button
            type="button"
            onClick={() => handleZoom(0.78)}
            title="Yakınlaş"
            className="p-2 text-slate-700 transition hover:bg-slate-100"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <div className="h-4 w-px bg-slate-200" />
          <button
            type="button"
            onClick={() => handleZoom(1.28)}
            title="Uzaklaş"
            className="p-2 text-slate-700 transition hover:bg-slate-100"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleToggleTopDown}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-sm backdrop-blur-xs transition ${
            isTopDown
              ? 'border-[#C4161C] bg-[#C4161C] text-white'
              : 'border-slate-200 bg-white/95 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Compass className="h-3.5 w-3.5" />
          {isTopDown ? '3D Açı' : 'Kuş Bakışı'}
        </button>

        <button
          type="button"
          onClick={handleResetCamera}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur-xs transition hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Sıfırla
        </button>
      </div>

      {/* School Hover Tooltip */}
      {hoveredSchool && (
        <div
          className="pointer-events-none absolute z-20 max-w-[240px] -translate-x-1/2 -translate-y-full rounded-xl border border-slate-200 bg-white/95 px-3 py-2 shadow-lg backdrop-blur-xs"
          style={{
            left: hoveredSchool.x,
            top: Math.max(hoveredSchool.y - 14, 16),
          }}
        >
          <div className="text-[10px] font-bold uppercase tracking-wide text-[#C4161C]">
            {hoveredSchool.school.district}
          </div>
          <div className="text-xs font-bold text-[#18181b] leading-snug">
            {hoveredSchool.school.schoolName}
          </div>
          <div className="mt-1 text-[11px] font-medium text-slate-600">
            {hoveredTraining
              ? `${hoveredTraining.studentCount} öğrenci · ${hoveredTraining.date}`
              : 'Henüz eğitim girilmedi'}
          </div>
          {hoveredSchool.overlapCount > 0 && (
            <div className="mt-1 text-[11px] font-semibold text-[#C4161C]">
              +{hoveredSchool.overlapCount} okul daha burada · Yakınlaş veya tekrar tıkla
            </div>
          )}
        </div>
      )}
    </div>
  );
};
