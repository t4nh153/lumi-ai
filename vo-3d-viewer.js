import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";

const stage = document.getElementById("case3dStage");
const loadingEl = document.getElementById("case3dLoading");
const shellEl = document.getElementById("case3dShell");

if (stage) {
  const scene = new THREE.Scene();
  scene.background = null;

  const camera = new THREE.PerspectiveCamera(
    36,
    Math.max(1, stage.clientWidth) / Math.max(1, stage.clientHeight),
    1,
    2000
  );
  camera.position.set(145, 92, 165);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  stage.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 85;
  controls.maxDistance = 380;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.35;

  // Hệ thống ánh sáng studio 3 điểm làm nổi khối & cạnh vát vỏ in 3D
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.05);
  hemiLight.position.set(0, 220, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
  keyLight.position.set(140, 220, 160);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 20;
  keyLight.shadow.camera.far = 600;
  const d = 120;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.75);
  fillLight.position.set(-160, 80, -120);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xfef08a, 0.45);
  rimLight.position.set(0, -80, -160);
  scene.add(rimLight);

  // Sàn nhận bóng mềm + lưới CAD nhẹ
  const floorGeo = new THREE.PlaneGeometry(500, 500);
  const floorMat = new THREE.ShadowMaterial({ opacity: 0.14 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -48;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(240, 16, 0x94a3b8, 0xcbd5e1);
  grid.position.y = -47.9;
  grid.material.opacity = 0.28;
  grid.material.transparent = true;
  scene.add(grid);

  const modelRoot = new THREE.Group();
  // Xoay đứng cụm vỏ để mặt trước hướng ra +Z và đáy nằm song song mặt bàn
  modelRoot.rotation.x = -Math.PI / 2;
  scene.add(modelRoot);

  const frontMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.42,
    metalness: 0.06,
  });
  const backMat = new THREE.MeshStandardMaterial({
    color: 0x0f2547,
    roughness: 0.46,
    metalness: 0.08,
  });

  let frontMesh = null;
  let backMesh = null;
  let targetExplode = 0;
  let currentExplode = 0;

  let camLerpTarget = null;
  const CAMERA_PRESETS = {
    iso: new THREE.Vector3(145, 92, 165),
    front: new THREE.Vector3(0, 8, 215),
    back: new THREE.Vector3(0, 10, -215),
    left: new THREE.Vector3(-215, 12, 0),
    top: new THREE.Vector3(0, 225, 20),
    inside: new THREE.Vector3(155, 65, 130),
  };

  function alignGeometryXZ(geo) {
    geo.computeBoundingBox();
    geo.computeVertexNormals();
    const box = geo.boundingBox;
    const cx = (box.min.x + box.max.x) / 2;
    const cz = (box.min.z + box.max.z) / 2;
    // Giữ nguyên mặt phẳng ghép Y = 0 của 2 mảnh (vo-tren: Y[-9..0], vo-duoi: Y[0..27])
    geo.translate(-cx, -9, -cz);
  }

  const loader = new STLLoader();
  async function loadStlWithFallback(filename) {
    for (const url of [filename, `models/${filename}`]) {
      try {
        return await loader.loadAsync(url);
      } catch (_) {}
    }
    throw new Error(`404: Chưa thấy file ${filename} trên GitHub`);
  }

  Promise.all([
    loadStlWithFallback("vo-tren.stl"),
    loadStlWithFallback("vo-duoi.stl"),
  ])
    .then(([geoFront, geoBack]) => {
      alignGeometryXZ(geoFront);
      alignGeometryXZ(geoBack);

      frontMesh = new THREE.Mesh(geoFront, frontMat);
      frontMesh.castShadow = true;
      frontMesh.receiveShadow = true;

      backMesh = new THREE.Mesh(geoBack, backMat);
      backMesh.castShadow = true;
      backMesh.receiveShadow = true;

      modelRoot.add(frontMesh);
      modelRoot.add(backMesh);

      if (loadingEl) loadingEl.style.display = "none";
    })
    .catch((err) => {
      if (loadingEl) {
        loadingEl.textContent = "⚠️ Không tải được file STL (" + err.message + "). Hãy mở qua web server / GitHub Pages.";
      }
    });

  // Tắt tự xoay khi người dùng tự kéo chuột
  controls.addEventListener("start", () => {
    camLerpTarget = null;
  });

  // Nút bật/tắt tự xoay 360°
  const btnAutoRotate = document.getElementById("btnAutoRotate");
  if (btnAutoRotate) {
    btnAutoRotate.addEventListener("click", () => {
      controls.autoRotate = !controls.autoRotate;
      btnAutoRotate.classList.toggle("active", controls.autoRotate);
    });
  }

  // Nút toàn màn hình
  const btnFs = document.getElementById("btnFullscreen3d");
  if (btnFs && shellEl) {
    btnFs.addEventListener("click", () => {
      if (!document.fullscreenElement) {
        shellEl.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    });
    document.addEventListener("fullscreenchange", () => {
      btnFs.textContent = document.fullscreenElement ? "✕ Thoát toàn màn hình" : "⛶ Mở toàn màn hình";
      setTimeout(resizeRenderer, 60);
    });
  }

  // Góc nhìn nhanh
  const explodeSlider = document.getElementById("explodeSlider");
  const explodeVal = document.getElementById("explodeVal");
  function setExplodePercent(pct) {
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    targetExplode = (clamped / 100) * 46;
    if (explodeSlider) explodeSlider.value = String(clamped);
    if (explodeVal) {
      explodeVal.textContent = clamped === 0 ? "Lắp sẵn (0%)" : `Tách ${Math.round(clamped)}%`;
    }
  }

  if (explodeSlider) {
    explodeSlider.addEventListener("input", (e) => {
      setExplodePercent(e.target.value);
    });
  }

  document.querySelectorAll("#viewPresetRow [data-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#viewPresetRow [data-view]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const key = btn.getAttribute("data-view");
      if (CAMERA_PRESETS[key]) {
        camLerpTarget = CAMERA_PRESETS[key].clone();
        controls.autoRotate = false;
        if (btnAutoRotate) btnAutoRotate.classList.remove("active");
        if (key === "inside") {
          setExplodePercent(85);
        } else if (key === "iso" && targetExplode > 0) {
          setExplodePercent(0);
        }
      }
    });
  });

  // Đổi màu nhựa in 3D
  document.querySelectorAll("#colorPresetRow [data-front]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#colorPresetRow [data-front]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      frontMat.color.set(btn.getAttribute("data-front"));
      backMat.color.set(btn.getAttribute("data-back"));
    });
  });

  // Ẩn / Hiện từng mảnh vỏ
  const toggleFront = document.getElementById("toggleFront");
  const toggleBack = document.getElementById("toggleBack");
  if (toggleFront) {
    toggleFront.addEventListener("change", () => {
      if (frontMesh) frontMesh.visible = toggleFront.checked;
    });
  }
  if (toggleBack) {
    toggleBack.addEventListener("change", () => {
      if (backMesh) backMesh.visible = toggleBack.checked;
    });
  }

  function resizeRenderer() {
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  const ro = new ResizeObserver(resizeRenderer);
  ro.observe(stage);

  function animate() {
    requestAnimationFrame(animate);

    // Chuyển động tách lớp mượt mà
    if (frontMesh && backMesh) {
      currentExplode += (targetExplode - currentExplode) * 0.12;
      // Trong hệ tọa độ modelRoot (chưa xoay X -90°), mặt trước ở -Y và thân sau ở +Y
      frontMesh.position.y = -currentExplode * 0.55;
      backMesh.position.y = currentExplode * 0.45;
    }

    // Chuyển góc camera mượt mà
    if (camLerpTarget) {
      camera.position.lerp(camLerpTarget, 0.1);
      if (camera.position.distanceTo(camLerpTarget) < 0.8) {
        camera.position.copy(camLerpTarget);
        camLerpTarget = null;
      }
    }

    controls.update();
    renderer.render(scene, camera);
  }

  animate();
}
