import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";

const stage = document.getElementById("wiring3dStage");
if (stage) {
  const inspectorEl = document.getElementById("wiring3dInspector");
  const tableBodyEl = document.getElementById("wiring3dTableBody");
  const modeHintEl = document.getElementById("wiring3dModeHint");

  // =========================================================================
  // 1. SCENE, CAMERA, RENDERER & ORBITCONTROLS (ZOOM CỰC SÁT + PAN TỰ DO)
  // =========================================================================
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);

  const camera = new THREE.PerspectiveCamera(
    36,
    Math.max(1, stage.clientWidth) / Math.max(1, stage.clientHeight),
    0.5,
    1400
  );
  camera.position.set(0, 152, 142);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  stage.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = true;
  controls.panSpeed = 0.95;
  controls.zoomSpeed = 1.25;
  controls.minDistance = 18; // Phóng cực sát đọc rõ từng chữ in lụa trên ảnh mạch thật!
  controls.maxDistance = 360;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(0, 4, 8);

  // Ánh sáng studio sáng rõ để ảnh linh kiện thật sắc nét không bị tối
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.85);
  hemiLight.position.set(0, 220, 0);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.05);
  dirLight.position.set(85, 190, 110);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 20;
  dirLight.shadow.camera.far = 480;
  const sd = 155;
  dirLight.shadow.camera.left = -sd;
  dirLight.shadow.camera.right = sd;
  dirLight.shadow.camera.top = sd;
  dirLight.shadow.camera.bottom = -sd;
  dirLight.shadow.bias = -0.0004;
  scene.add(dirLight);

  // Thảm chống tĩnh điện ESD màu xanh kỹ thuật + lưới tọa độ
  const desk = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 300),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88, metalness: 0.06 })
  );
  desk.rotation.x = -Math.PI / 2;
  desk.receiveShadow = true;
  scene.add(desk);

  const grid = new THREE.GridHelper(340, 34, 0x334155, 0x1e293b);
  grid.position.y = 0.05;
  scene.add(grid);

  // =========================================================================
  // 2. BỘ NẠP TEXTURE ẢNH LINH KIỆN THẬT & HÀM TẠO NHÃN / CHÂN CẮM
  // =========================================================================
  const texLoader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  function loadPartTexture(path) {
    const tex = texLoader.load(path);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  // Tạo bo mạch 3D có mặt trên dán ảnh thật sắc nét (transparent PNG) + thân dày 3D
  function createTexturedBoard(w, h, d, imgPath, sideColor, info) {
    const grp = new THREE.Group();
    const topTex = loadPartTexture(imgPath);

    // Thân khối 3D tạo độ dày PCB thật
    const bodyMat = new THREE.MeshStandardMaterial({ color: sideColor, roughness: 0.55, metalness: 0.2 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, h, d * 0.96), bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);

    // Mặt trên dán ảnh chụp thật độ phân giải cao
    const topPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({
        map: topTex,
        transparent: true,
        alphaTest: 0.08,
        roughness: 0.35,
        metalness: 0.08,
      })
    );
    topPlane.rotation.x = -Math.PI / 2;
    topPlane.position.y = h / 2 + 0.08;
    grp.add(topPlane);

    if (info) {
      topPlane.userData.inspectInfo = info;
      body.userData.inspectInfo = info;
      interactiveMeshes.push(topPlane, body);
    }
    return grp;
  }

  const allPinSprites = [];
  const interactiveMeshes = [];
  const wireRecords = [];
  const pinRegistry = {};

  function makeLabelSprite(text, opts = {}) {
    const {
      bg = "rgba(15, 23, 42, 0.92)",
      border = "#38bdf8",
      color = "#f8fafc",
      fontSize = 26,
      padX = 14,
      padY = 7,
      scale = 0.13,
      bold = true,
    } = opts;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const fontStr = `${bold ? "700" : "600"} ${fontSize}px system-ui, -apple-system, Segoe UI, Roboto, sans-serif`;
    ctx.font = fontStr;
    const metrics = ctx.measureText(text);
    const w = Math.ceil(metrics.width + padX * 2);
    const h = Math.ceil(fontSize + padY * 2);
    canvas.width = w;
    canvas.height = h;

    ctx.font = fontStr;
    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 3;
    const r = 9;
    ctx.beginPath();
    ctx.moveTo(r, 1.5);
    ctx.lineTo(w - r, 1.5);
    ctx.quadraticCurveTo(w - 1.5, 1.5, w - 1.5, r);
    ctx.lineTo(w - 1.5, h - r);
    ctx.quadraticCurveTo(w - 1.5, h - 1.5, w - r, h - 1.5);
    ctx.lineTo(r, h - 1.5);
    ctx.quadraticCurveTo(1.5, h - 1.5, 1.5, h - r);
    ctx.lineTo(1.5, r);
    ctx.quadraticCurveTo(1.5, 1.5, r, 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, h / 2 + 1);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(w * scale, h * scale, 1);
    sprite.renderOrder = 25;
    return sprite;
  }

  const pinMatGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.88 });
  const pinSleeveMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });

  // Cắm chốt đồng đúng tọa độ (lx, ly, lz) ngay tại tâm lỗ chân trên ảnh PCB thật
  function addPin(parentGroup, key, label, lx, ly, lz, labelOffset = [0, 3.2, 0], pinColor = "#fbbf24") {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 1.2, 12), pinSleeveMat);
    sleeve.position.set(lx, ly + 0.6, lz);
    parentGroup.add(sleeve);

    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 3.4, 10), pinMatGold);
    pin.position.set(lx, ly + 1.9, lz);
    pin.castShadow = true;
    parentGroup.add(pin);

    const sp = makeLabelSprite(label, {
      bg: "rgba(2, 6, 23, 0.9)",
      border: pinColor,
      color: "#f8fafc",
      fontSize: 21,
      padX: 8,
      padY: 4,
      scale: 0.078,
    });
    sp.position.set(lx + labelOffset[0], ly + 3.4 + labelOffset[1], lz + labelOffset[2]);
    parentGroup.add(sp);
    allPinSprites.push(sp);

    parentGroup.updateMatrixWorld(true);
    const worldPos = new THREE.Vector3(lx, ly + 3.5, lz).applyMatrix4(parentGroup.matrixWorld);
    pinRegistry[key] = worldPos;
    return worldPos;
  }

  function addDeviceBadge(parentGroup, title, subtitle, yOffset, borderColor = "#38bdf8") {
    const sp = makeLabelSprite(title, {
      bg: "rgba(15, 23, 42, 0.94)",
      border: borderColor,
      color: "#ffffff",
      fontSize: 27,
      padX: 15,
      padY: 7,
      scale: 0.13,
    });
    sp.position.set(0, yOffset, 0);
    parentGroup.add(sp);

    if (subtitle) {
      const sub = makeLabelSprite(subtitle, {
        bg: "rgba(30, 41, 59, 0.9)",
        border: "#475569",
        color: "#cbd5e1",
        fontSize: 19,
        padX: 11,
        padY: 4,
        scale: 0.095,
        bold: false,
      });
      sub.position.set(0, yOffset - 4.0, 0);
      parentGroup.add(sub);
    }
  }

  function makeBox(w, h, d, color, roughness = 0.45, metalness = 0.15) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness, metalness })
    );
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // =========================================================================
  // 3. DỰNG TOÀN BỘ LINH KIỆN BẰNG ẢNH THẬT (parts/*.png) + ĐÚNG TỌA ĐỘ CHÂN
  // =========================================================================
  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  // --- A. ESP32-S3 N16R8 DEVKITC-1 (NẰM NGANG TRUNG TÂM, ẢNH THẬT 548x243) ---
  const ESP_W = 74;
  const ESP_D = 32.8;
  const ESP_H = 2.6;
  const espGroup = new THREE.Group();
  espGroup.position.set(0, 2.0, 6);
  rootGroup.add(espGroup);

  const espBoard = createTexturedBoard(ESP_W, ESP_H, ESP_D, "parts/esp32s3.png", 0x111827, {
    title: "ESP32-S3 N16R8 DevKitC-1 (Vi điều khiển trung tâm)",
    detail: "Ảnh mạch thật: 16MB Flash • 8MB PSRAM • 2 cổng USB-C bên phải • 22 chân hàng trên & 22 chân hàng dưới.",
  });
  espGroup.add(espBoard);
  addDeviceBadge(espGroup, "ESP32-S3 N16R8", "Vi điều khiển trung tâm (44 chân)", 19, "#38bdf8");

  // Hàm tính đúng tọa độ X theo chỉ số lỗ 0..21 trên ảnh thật esp32s3.png
  const espPinX = (idx) => {
    const u = 0.145 + (idx / 21) * (0.962 - 0.145);
    return (u - 0.5) * ESP_W;
  };
  const ESP_TOP_Z = (0.068 - 0.5) * ESP_D; // Hàng chân trên (GND..1,2,42,41,40,39..47..GND)
  const ESP_BOT_Z = (0.932 - 0.5) * ESP_D; // Hàng chân dưới (3V3..4,5,6,7,15,16,17..5Vin,GND)

  // Hàng TRÊN ESP32-S3
  const espTopUsed = [
    ["ESP_GND_T", "GND", 0, "#94a3b8"],
    ["ESP_IO1", "IO1", 3, "#4ade80"],
    ["ESP_IO2", "IO2", 4, "#c084fc"],
    ["ESP_IO42", "IO42", 5, "#facc15"],
    ["ESP_IO41", "IO41", 6, "#60a5fa"],
    ["ESP_IO40", "IO40", 7, "#4ade80"],
    ["ESP_IO39", "IO39", 8, "#38bdf8"],
    ["ESP_IO47", "IO47", 16, "#facc15"],
    ["ESP_GND_T2", "GND", 21, "#94a3b8"],
  ];
  espTopUsed.forEach(([k, lbl, idx, col]) =>
    addPin(espGroup, k, lbl, espPinX(idx), ESP_H / 2, ESP_TOP_Z, [0, 0.8, -2.5], col)
  );

  // Hàng DƯỚI ESP32-S3
  const espBotUsed = [
    ["ESP_3V3", "3V3", 0, "#ef4444"],
    ["ESP_IO4", "IO4", 3, "#2dd4bf"],
    ["ESP_IO5", "IO5", 4, "#facc15"],
    ["ESP_IO6", "IO6", 5, "#c084fc"],
    ["ESP_IO7", "IO7", 6, "#4ade80"],
    ["ESP_IO15", "IO15", 7, "#fb923c"],
    ["ESP_IO16", "IO16", 8, "#60a5fa"],
    ["ESP_IO17", "IO17", 9, "#f59e0b"],
    ["ESP_5V", "5Vin", 20, "#ef4444"],
    ["ESP_GND_B", "GND", 21, "#94a3b8"],
  ];
  espBotUsed.forEach(([k, lbl, idx, col]) =>
    addPin(espGroup, k, lbl, espPinX(idx), ESP_H / 2, ESP_BOT_Z, [0, 0.8, 2.5], col)
  );

  // --- B. MÀN HÌNH TFT 1.54" ST7789 (ẢNH THẬT 285x387, PHÍA TRÊN PHẢI) ---
  const TFT_W = 36;
  const TFT_D = 48.8;
  const TFT_H = 3.0;
  const tftGroup = new THREE.Group();
  tftGroup.position.set(10, 2.0, -52);
  rootGroup.add(tftGroup);

  const tftBoard = createTexturedBoard(TFT_W, TFT_H, TFT_D, "parts/tft154.png", 0x1d4ed8, {
    title: "Màn hình TFT 1.54\" ST7789 (240×240 IPS SPI)",
    detail: "8 chân thật trên bo: GND→GND | VCC→3V3 | SCL→IO42 | SDA→IO41 | RST→IO2 | DC→IO1 | CS (bỏ trống) | BL→IO17",
  });
  tftGroup.add(tftBoard);
  addDeviceBadge(tftGroup, "TFT 1.54\" ST7789", "240×240 IPS • 8 chân SPI", 17, "#60a5fa");

  // 8 lỗ chân hàng trên của tft154.png: u = 0.215..0.775, v = 0.075
  const tftPinX = (idx) => (0.215 + (idx / 7) * (0.775 - 0.215) - 0.5) * TFT_W;
  const TFT_PIN_Z = (0.075 - 0.5) * TFT_D;
  const tftPinDefs = [
    ["TFT_GND", "GND", 0, "#94a3b8"],
    ["TFT_VCC", "VCC", 1, "#ef4444"],
    ["TFT_SCL", "SCL", 2, "#facc15"],
    ["TFT_SDA", "SDA", 3, "#60a5fa"],
    ["TFT_RST", "RST", 4, "#c084fc"],
    ["TFT_DC", "DC", 5, "#4ade80"],
    ["TFT_BLK", "BL", 7, "#f59e0b"],
  ];
  tftPinDefs.forEach(([k, lbl, idx, col]) =>
    addPin(tftGroup, k, lbl, tftPinX(idx), TFT_H / 2, TFT_PIN_Z, [0, 0.8, -2.5], col)
  );

  // --- C. MICRO KỸ THUẬT SỐ INMP441 TRÒN (ẢNH THẬT 358x358, TRÊN TRÁI) ---
  const MIC_R = 13.5;
  const MIC_H = 2.2;
  const micGroup = new THREE.Group();
  micGroup.position.set(-56, 2.0, -34);
  rootGroup.add(micGroup);

  const micBody = new THREE.Mesh(
    new THREE.CylinderGeometry(MIC_R * 0.96, MIC_R * 0.96, MIC_H, 36),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.25 })
  );
  micBody.castShadow = true;
  micBody.receiveShadow = true;
  micGroup.add(micBody);

  const micTop = new THREE.Mesh(
    new THREE.PlaneGeometry(MIC_R * 2, MIC_R * 2),
    new THREE.MeshStandardMaterial({
      map: loadPartTexture("parts/inmp441.png"),
      transparent: true,
      alphaTest: 0.1,
      roughness: 0.35,
    })
  );
  micTop.rotation.x = -Math.PI / 2;
  micTop.position.y = MIC_H / 2 + 0.08;
  micGroup.add(micTop);
  const micInfo = {
    title: "Micro I2S INMP441 (24-bit MEMS)",
    detail: "Hàng trên: SCK→IO5 | WS→IO4 | L/R→GND • Hàng dưới: SD→IO6 | VDD→3V3 | GND→GND",
  };
  micBody.userData.inspectInfo = micInfo;
  micTop.userData.inspectInfo = micInfo;
  interactiveMeshes.push(micBody, micTop);

  addDeviceBadge(micGroup, "Micro INMP441", "I2S 24-bit • Lỗ thu âm MEMS", 16, "#2dd4bf");

  // 6 lỗ chân chuẩn theo ảnh inmp441.png (trên: SCK, WS, L/R | dưới: SD, VDD, GND)
  const micPos = (u, v) => [(u - 0.5) * MIC_R * 2, (v - 0.5) * MIC_R * 2];
  const micPins = [
    ["MIC_SCK", "SCK", 0.34, 0.22, [0, 0.6, -2.5], "#facc15"],
    ["MIC_WS", "WS", 0.50, 0.22, [0, 0.6, -2.5], "#2dd4bf"],
    ["MIC_LR", "L/R", 0.66, 0.22, [0, 0.6, -2.5], "#94a3b8"],
    ["MIC_SD", "SD", 0.34, 0.78, [0, 0.6, 2.5], "#c084fc"],
    ["MIC_VDD", "VDD", 0.50, 0.78, [0, 0.6, 2.5], "#ef4444"],
    ["MIC_GND", "GND", 0.66, 0.78, [0, 0.6, 2.5], "#94a3b8"],
  ];
  micPins.forEach(([k, lbl, u, v, off, col]) => {
    const [lx, lz] = micPos(u, v);
    addPin(micGroup, k, lbl, lx, MIC_H / 2, lz, off, col);
  });

  // --- D. AMPLY MAX98357A TÍM (ẢNH THẬT 318x336, PHÍA DƯỚI TRÁI) ---
  const AMP_W = 26;
  const AMP_D = 27.5;
  const AMP_H = 2.4;
  const ampGroup = new THREE.Group();
  ampGroup.position.set(-54, 2.0, 36);
  rootGroup.add(ampGroup);

  const ampBoard = createTexturedBoard(AMP_W, AMP_H, AMP_D, "parts/max98357a.png", 0x6d28d9, {
    title: "Amply Class-D MAX98357A (3W I2S)",
    detail: "Hàng 7 chân dưới: LRC→IO16 | BCLK→IO15 | DIN→IO7 | GND→GND | Vin→5V • 2 lỗ trên (-) (+) ra Loa hộp.",
  });
  ampGroup.add(ampBoard);
  addDeviceBadge(ampGroup, "Amply MAX98357A", "Class-D 3W • Mạch tím I2S", 17, "#a855f7");

  // 7 lỗ chân hàng dưới trên max98357a.png: u = 0.08..0.92, v = 0.89
  const ampBotX = (idx) => (0.085 + (idx / 6) * (0.915 - 0.085) - 0.5) * AMP_W;
  const AMP_BOT_Z = (0.89 - 0.5) * AMP_D;
  addPin(ampGroup, "AMP_LRC", "LRC", ampBotX(0), AMP_H / 2, AMP_BOT_Z, [0, 0.8, 2.6], "#60a5fa");
  addPin(ampGroup, "AMP_BCLK", "BCLK", ampBotX(1), AMP_H / 2, AMP_BOT_Z, [0, 0.8, 2.6], "#fb923c");
  addPin(ampGroup, "AMP_DIN", "DIN", ampBotX(2), AMP_H / 2, AMP_BOT_Z, [0, 0.8, 2.6], "#4ade80");
  addPin(ampGroup, "AMP_GND", "GND", ampBotX(5), AMP_H / 2, AMP_BOT_Z, [0, 0.8, 2.6], "#94a3b8");
  addPin(ampGroup, "AMP_VIN", "Vin", ampBotX(6), AMP_H / 2, AMP_BOT_Z, [0, 0.8, 2.6], "#ef4444");

  // 2 lỗ ra loa ở trên: (-) trái u=0.39, (+) phải u=0.61, v=0.18
  const AMP_TOP_Z = (0.18 - 0.5) * AMP_D;
  addPin(ampGroup, "AMP_SPKM", "SPK-", (0.39 - 0.5) * AMP_W, AMP_H / 2, AMP_TOP_Z, [-2.2, 0.8, -2.0], "#94a3b8");
  addPin(ampGroup, "AMP_SPKP", "SPK+", (0.61 - 0.5) * AMP_W, AMP_H / 2, AMP_TOP_Z, [2.2, 0.8, -2.0], "#ef4444");

  // --- E. LOA HỘP CHỮ NHẬT 8Ω–2W (ẢNH THẬT speaker.png, TRÁI NGOÀI CÙNG) ---
  const SPK_W = 44;
  const SPK_D = 28;
  const SPK_H = 10;
  const spkGroup = new THREE.Group();
  spkGroup.position.set(-100, 5.2, 36);
  rootGroup.add(spkGroup);

  const spkBoard = createTexturedBoard(SPK_W, SPK_H, SPK_D, "parts/speaker.png", 0x111827, {
    title: "Loa hộp cộng hưởng 8Ω – 2W (Có 4 tai bắt ốc)",
    detail: "Đấu 2 dây đỏ (+) và đen (-) thẳng vào cọc (+) và (-) phía trên mạch MAX98357A.",
  });
  spkGroup.add(spkBoard);
  addDeviceBadge(spkGroup, "Loa hộp 8Ω – 2W", "Cộng hưởng âm thanh rõ nét", 15, "#fb923c");
  addPin(spkGroup, "SPK_POS", "+", 16, SPK_H / 2, -6, [0, 1.0, -2.4], "#ef4444");
  addPin(spkGroup, "SPK_NEG", "-", 16, SPK_H / 2, 6, [0, 1.0, 2.4], "#94a3b8");

  // --- F. CỤM 3 NÚT BẤM VẬT LÝ (PHÍA PHẢI TRÊN) ---
  const btnGroup = new THREE.Group();
  btnGroup.position.set(66, 2.0, -24);
  rootGroup.add(btnGroup);

  const btnBoard = makeBox(36, 2.0, 22, 0x0f766e, 0.5, 0.15);
  btnGroup.add(btnBoard);
  const btnInfo = {
    title: "Cụm 3 nút nhấn vật lý (WAKE / VOL+ / VOL-)",
    detail: "WAKE→GPIO47 | VOL+→GPIO40 | VOL-→GPIO39 | Chân chung nối GND.",
  };
  btnBoard.userData.inspectInfo = btnInfo;
  interactiveMeshes.push(btnBoard);

  [
    { x: -11, col: 0x22c55e, key: "BTN_VOLP", lbl: "VOL+" },
    { x: 0, col: 0x38bdf8, key: "BTN_VOLM", lbl: "VOL-" },
    { x: 11, col: 0xfacc15, key: "BTN_WAKE", lbl: "WAKE" },
  ].forEach((b) => {
    const h = makeBox(7, 3.0, 7, 0xe2e8f0, 0.4, 0.3);
    h.position.set(b.x, 2.5, -1.5);
    btnGroup.add(h);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.3, 2.5, 18),
      new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.35 })
    );
    cap.position.set(b.x, 4.7, -1.5);
    btnGroup.add(cap);
    addPin(btnGroup, b.key, b.lbl, b.x, 1.2, 7.2, [0, 0.6, 2.5], "#facc15");
  });
  addPin(btnGroup, "BTN_GND", "GND", -14.5, 1.2, -7.2, [-2.6, 0.6, 0], "#94a3b8");
  addDeviceBadge(btnGroup, "Phím Wake / Vol+ / Vol-", "GPIO 47 • 40 • 39 + GND", 16, "#34d399");

  // --- G1. OPTION 1: NGUỒN CÓ PIN (PIN LIPO 3.7V 3000mAh THẬT + TP4056 + CÔNG TẮC + BOOST 5V) ---
  const batteryGroup = new THREE.Group();
  rootGroup.add(batteryGroup);

  // Pin LiPo 3.7V 3000mAh bọc Kapton vàng (ảnh thật battery_lipo.png)
  const batCellGroup = new THREE.Group();
  batCellGroup.position.set(-4, 3.2, 68);
  batteryGroup.add(batCellGroup);

  const batBoard = createTexturedBoard(42, 6.0, 33, "parts/battery_lipo.png", 0xeab308, {
    title: "Pin LiPo dẹt 3.7V – 3000mAh (Bọc Kapton vàng)",
    detail: "Lắp gọn mặt sau vỏ in 3D LUMI. Nối dây Đỏ (+) và Đen (-) vào B+/B- trên mạch sạc bảo vệ TP4056.",
  });
  batCellGroup.add(batBoard);
  addDeviceBadge(batCellGroup, "Pin LiPo 3.7V 3000mAh", "Pin dẹt siêu gọn • Dùng 6–8 giờ", 15, "#facc15");
  addPin(batCellGroup, "BAT_POS", "B+", 17, 3.0, -7, [2.4, 0.8, 0], "#ef4444");
  addPin(batCellGroup, "BAT_NEG", "B-", 17, 3.0, 7, [2.4, 0.8, 0], "#94a3b8");

  // Mạch sạc bảo vệ TP4056 USB-C
  const tpGroup = new THREE.Group();
  tpGroup.position.set(42, 2.0, 68);
  batteryGroup.add(tpGroup);
  const tpPcb = makeBox(24, 2.2, 16, 0x1e40af, 0.45, 0.2);
  tpGroup.add(tpPcb);
  tpPcb.userData.inspectInfo = {
    title: "Mạch sạc & bảo vệ Pin TP4056 (USB-C)",
    detail: "Sạc đầy 4.2V tự ngắt, chống xả kiệt. B+/B- nối Pin LiPo 3000mAh, OUT+/OUT- qua công tắc tới Boost 5V.",
  };
  interactiveMeshes.push(tpPcb);
  const tpUsb = makeBox(6.5, 2.8, 7.5, 0x94a3b8, 0.25, 0.85);
  tpUsb.position.set(0, 2.2, 6.2);
  tpGroup.add(tpUsb);
  addDeviceBadge(tpGroup, "Mạch sạc TP4056", "Cổng USB-C • Bảo vệ pin", 15, "#38bdf8");
  addPin(tpGroup, "TP_BP", "B+", -9.5, 1.2, -4.5, [-2.4, 0.6, 0], "#ef4444");
  addPin(tpGroup, "TP_BM", "B-", -9.5, 1.2, 4.5, [-2.4, 0.6, 0], "#94a3b8");
  addPin(tpGroup, "TP_OUTP", "OUT+", 9.5, 1.2, -4.5, [2.8, 0.6, 0], "#ef4444");
  addPin(tpGroup, "TP_OUTM", "OUT-", 9.5, 1.2, 4.5, [2.8, 0.6, 0], "#94a3b8");

  // Công tắc nguồn ON/OFF
  const swGroup = new THREE.Group();
  swGroup.position.set(70, 2.4, 54);
  batteryGroup.add(swGroup);
  const swBody = makeBox(11, 4.5, 7, 0x334155, 0.5, 0.3);
  swGroup.add(swBody);
  swBody.userData.inspectInfo = {
    title: "Công tắc trượt ON / OFF",
    detail: "Ngắt dây dương (+) giữa TP4056 [OUT+] và Boost 5V [IN+] để tắt hẳn nguồn khi không sử dụng.",
  };
  interactiveMeshes.push(swBody);
  const swKnob = makeBox(3.5, 3.0, 3.5, 0xef4444, 0.35, 0.1);
  swKnob.position.set(2, 3.4, 0);
  swGroup.add(swKnob);
  addDeviceBadge(swGroup, "Công tắc ON/OFF", "Ngắt nguồn dương", 13, "#f87171");
  addPin(swGroup, "SW_IN", "IN", -3.8, 2.2, 0, [0, 0.8, 2.2], "#ef4444");
  addPin(swGroup, "SW_OUT", "OUT", 3.8, 2.2, 0, [0, 0.8, 2.2], "#ef4444");

  // Mạch tăng áp Boost 5V MT3608
  const boostGroup = new THREE.Group();
  boostGroup.position.set(78, 2.0, 28);
  batteryGroup.add(boostGroup);
  const boostPcb = makeBox(24, 2.2, 16, 0x065f46, 0.45, 0.2);
  boostGroup.add(boostPcb);
  boostPcb.userData.inspectInfo = {
    title: "Mạch tăng áp Boost 5V (MT3608)",
    detail: "Nâng áp 3.7V từ Pin LiPo lên 5V chuẩn cấp vào chân 5Vin của ESP32-S3 và Vin của MAX98357A.",
  };
  interactiveMeshes.push(boostPcb);
  const inductor = makeBox(6.5, 4.0, 6.5, 0x334155, 0.4, 0.4);
  inductor.position.set(0, 3.0, 0);
  boostGroup.add(inductor);
  addDeviceBadge(boostGroup, "Boost 5V (MT3608)", "Nâng áp 3.7V → 5V ổn định", 15, "#34d399");
  addPin(boostGroup, "BST_INP", "IN+", -4.5, 1.2, 6.2, [-2.5, 0.6, 2.2], "#ef4444");
  addPin(boostGroup, "BST_INM", "IN-", 4.5, 1.2, 6.2, [2.5, 0.6, 2.2], "#94a3b8");
  addPin(boostGroup, "BST_5V", "5V+", -9.5, 1.2, -4.5, [-2.6, 0.6, 0], "#ef4444");
  addPin(boostGroup, "BST_GND", "GND", -9.5, 1.2, 4.5, [-2.6, 0.6, 0], "#94a3b8");

  // --- G2. OPTION 2: BẢN KHÔNG PIN (CÁP USB-C 5V CẮM TRỰC TIẾP CỔNG USB-C PHẢI CỦA ESP32) ---
  const usbDirectGroup = new THREE.Group();
  usbDirectGroup.visible = false;
  rootGroup.add(usbDirectGroup);

  const plugGroup = new THREE.Group();
  plugGroup.position.set(52, 3.5, 11);
  usbDirectGroup.add(plugGroup);

  const plugBody = makeBox(18, 5.5, 11, 0xf8fafc, 0.35, 0.1);
  plugGroup.add(plugBody);
  plugBody.userData.inspectInfo = {
    title: "Cáp nguồn trực tiếp USB-C 5V – 2A (Bản Không Pin)",
    detail: "Cắm thẳng vào cổng USB-C bên phải ESP32-S3. Không cần Pin LiPo, TP4056, Công tắc và Boost 5V.",
  };
  interactiveMeshes.push(plugBody);
  const plugNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.3, 18, 16),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
  );
  plugNeck.rotation.z = Math.PI / 2;
  plugNeck.position.set(17, 0, 0);
  plugGroup.add(plugNeck);
  const plugTip = makeBox(6.5, 2.8, 8.2, 0x94a3b8, 0.25, 0.85);
  plugTip.position.set(-11.5, 0, 0);
  plugGroup.add(plugTip);
  addDeviceBadge(plugGroup, "Cáp USB-C 5V – 2A", "Cắm trực tiếp (Không dùng Pin)", 14, "#facc15");

  // --- H. KHUNG VỎ IN 3D X-RAY (TÙY CHỌN BẬT/TẮT TỪ FILE vo-duoi.stl THẬT) ---
  const caseXrayGroup = new THREE.Group();
  caseXrayGroup.visible = false;
  rootGroup.add(caseXrayGroup);
  let caseLoaded = false;

  function loadCaseXrayOnce() {
    if (caseLoaded) return;
    caseLoaded = true;
    const loader = new STLLoader();
    const tryLoad = (urls, idx = 0) => {
      if (idx >= urls.length) return;
      loader.load(
        urls[idx],
        (geo) => {
          geo.computeBoundingBox();
          geo.computeVertexNormals();
          const box = geo.boundingBox;
          const cx = (box.min.x + box.max.x) / 2;
          const cy = (box.min.y + box.max.y) / 2;
          const cz = (box.min.z + box.max.z) / 2;
          geo.translate(-cx, -cy, -cz);

          const mat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.18,
            roughness: 0.3,
            metalness: 0.1,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.scale.set(1.55, 1.55, 1.55);
          mesh.position.set(0, 18, 6);
          caseXrayGroup.add(mesh);

          const edges = new THREE.LineSegments(
            new THREE.EdgesGeometry(geo, 22),
            new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
          );
          edges.scale.copy(mesh.scale);
          edges.position.copy(mesh.position);
          caseXrayGroup.add(edges);
        },
        undefined,
        () => tryLoad(urls, idx + 1)
      );
    };
    tryLoad(["vo-duoi.stl", "models/vo-duoi.stl"]);
  }

  // =========================================================================
  // 4. VẼ TOÀN BỘ DÂY NỐI 3D CẮM THẲNG VÀO TÂM LỖ CHÂN TRÊN ẢNH THẬT
  // =========================================================================
  function createWire(spec) {
    const { id, group, mode = "all", from, to, color, label, desc, arc = 12, via = null } = spec;
    const p1 = pinRegistry[from];
    const p2 = pinRegistry[to];
    if (!p1 || !p2) return;

    const pts = [p1.clone(), new THREE.Vector3(p1.x, p1.y + 3.2, p1.z)];
    if (via && Array.isArray(via)) {
      via.forEach((v) => pts.push(new THREE.Vector3(v[0], v[1], v[2])));
    } else {
      const mid = p1.clone().lerp(p2, 0.5);
      mid.y = Math.max(p1.y, p2.y) + arc;
      pts.push(mid);
    }
    pts.push(new THREE.Vector3(p2.x, p2.y + 3.2, p2.z), p2.clone());

    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 38, 0.68, 10, false);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.34,
      metalness: 0.12,
      emissive: new THREE.Color(color),
      emissiveIntensity: 0.14,
      transparent: true,
      opacity: 1,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.userData.inspectInfo = { title: label, detail: desc, wireId: id };
    interactiveMeshes.push(mesh);

    if (mode === "battery") batteryGroup.add(mesh);
    else if (mode === "usb") usbDirectGroup.add(mesh);
    else rootGroup.add(mesh);

    wireRecords.push({ id, group, mode, mesh, mat, baseColor: color, label, desc });
  }

  const WIRE_SPECS = [
    // --- MÀN HÌNH TFT 1.54" ST7789 ---
    { id: "tft_gnd", group: "tft", from: "TFT_GND", to: "ESP_GND_T", color: 0x64748b, label: "Mass TFT GND (Đen)", desc: "TFT 1.54\" [GND] ──► ESP32-S3 [GND]", via: [[-20, 16, -68], [-26, 15, -18]] },
    { id: "tft_vcc", group: "tft", from: "TFT_VCC", to: "ESP_3V3", color: 0xef4444, label: "Nguồn TFT VCC 3.3V (Đỏ)", desc: "TFT 1.54\" [VCC] ──► ESP32-S3 [3V3]", via: [[-24, 18, -72], [-34, 18, 22]] },
    { id: "tft_scl", group: "tft", from: "TFT_SCL", to: "ESP_IO42", color: 0xfacc15, label: "Xung nhịp SPI SCL (Vàng)", desc: "TFT 1.54\" [SCL] ──► ESP32-S3 [GPIO 42]", via: [[2, 16, -78], [-16, 16, -78], [-16, 15, -20]] },
    { id: "tft_sda", group: "tft", from: "TFT_SDA", to: "ESP_IO41", color: 0x3b82f6, label: "Dữ liệu SPI SDA/MOSI (Xanh dương)", desc: "TFT 1.54\" [SDA] ──► ESP32-S3 [GPIO 41]", via: [[10, 18, -80], [-12, 18, -80], [-12, 16, -20]] },
    { id: "tft_rst", group: "tft", from: "TFT_RST", to: "ESP_IO2", color: 0xa855f7, label: "Reset màn hình RST (Tím)", desc: "TFT 1.54\" [RST] ──► ESP32-S3 [GPIO 2]", via: [[16, 20, -82], [-20, 20, -82], [-20, 17, -20]] },
    { id: "tft_dc", group: "tft", from: "TFT_DC", to: "ESP_IO1", color: 0x22c55e, label: "Chọn Data/Command DC (Xanh lá)", desc: "TFT 1.54\" [DC] ──► ESP32-S3 [GPIO 1]", via: [[22, 22, -84], [-22, 22, -84], [-22, 18, -20]] },
    { id: "tft_blk", group: "tft", from: "TFT_BLK", to: "ESP_IO17", color: 0xf97316, label: "Đèn nền Backlight BL (Cam)", desc: "TFT 1.54\" [BL] ──► ESP32-S3 [GPIO 17]", via: [[34, 21, -74], [34, 21, -18], [-1, 20, 28]] },

    // --- MICRO INMP441 ---
    { id: "mic_vdd", group: "mic", from: "MIC_VDD", to: "ESP_3V3", color: 0xef4444, label: "Nguồn Micro VDD 3.3V (Đỏ)", desc: "INMP441 [VDD] ──► ESP32-S3 [3V3]", via: [[-56, 15, -6], [-32, 15, 18]] },
    { id: "mic_gnd", group: "mic", from: "MIC_GND", to: "ESP_GND_T", color: 0x64748b, label: "Mass Micro GND (Đen)", desc: "INMP441 [GND] ──► ESP32-S3 [GND]", via: [[-42, 13, -16]] },
    { id: "mic_lr", group: "mic", from: "MIC_LR", to: "MIC_GND", color: 0x94a3b8, label: "Chọn kênh L/R (Xám)", desc: "INMP441 [L/R] ──► nối tắt sang [GND] (Kênh trái)", arc: 7 },
    { id: "mic_ws", group: "mic", from: "MIC_WS", to: "ESP_IO4", color: 0x14b8a6, label: "I2S Word Select WS (Xanh ngọc)", desc: "INMP441 [WS] ──► ESP32-S3 [GPIO 4]", via: [[-56, 17, -44], [-40, 17, 26]] },
    { id: "mic_sck", group: "mic", from: "MIC_SCK", to: "ESP_IO5", color: 0xfacc15, label: "I2S Clock SCK (Vàng)", desc: "INMP441 [SCK] ──► ESP32-S3 [GPIO 5]", via: [[-66, 19, -42], [-44, 19, 28]] },
    { id: "mic_sd", group: "mic", from: "MIC_SD", to: "ESP_IO6", color: 0xa855f7, label: "I2S Data SD (Tím)", desc: "INMP441 [SD] ──► ESP32-S3 [GPIO 6]", via: [[-62, 16, 4], [-36, 16, 28]] },

    // --- AMPLY MAX98357A + LOA HỘP 8Ω–2W ---
    { id: "amp_lrc", group: "amp", from: "AMP_LRC", to: "ESP_IO16", color: 0x3b82f6, label: "I2S Left/Right Clock LRC (Xanh dương)", desc: "MAX98357A [LRC] ──► ESP32-S3 [GPIO 16]", via: [[-56, 15, 56], [-6, 15, 36]] },
    { id: "amp_bclk", group: "amp", from: "AMP_BCLK", to: "ESP_IO15", color: 0xf97316, label: "I2S Bit Clock BCLK (Cam)", desc: "MAX98357A [BCLK] ──► ESP32-S3 [GPIO 15]", via: [[-50, 17, 54], [-10, 17, 34]] },
    { id: "amp_din", group: "amp", from: "AMP_DIN", to: "ESP_IO7", color: 0x22c55e, label: "I2S Audio Data DIN (Xanh lá)", desc: "MAX98357A [DIN] ──► ESP32-S3 [GPIO 7]", via: [[-44, 19, 52], [-14, 19, 32]] },
    { id: "amp_gnd", group: "amp", from: "AMP_GND", to: "ESP_GND_B", color: 0x64748b, label: "Mass Amply GND (Đen)", desc: "MAX98357A [GND] ──► ESP32-S3 [GND]", via: [[-34, 13, 52], [32, 13, 32]] },
    { id: "amp_vin", group: "amp", from: "AMP_VIN", to: "ESP_5V", color: 0xef4444, label: "Nguồn Amply Vin 5V (Đỏ)", desc: "MAX98357A [Vin] ──► ESP32-S3 [5Vin]", via: [[-30, 15, 48], [28, 15, 30]] },
    { id: "spk_pos", group: "amp", from: "AMP_SPKP", to: "SPK_POS", color: 0xef4444, label: "Dây Loa dương (+) (Đỏ)", desc: "MAX98357A [+] ──► Loa hộp 8Ω–2W [+]", arc: 11 },
    { id: "spk_neg", group: "amp", from: "AMP_SPKM", to: "SPK_NEG", color: 0x475569, label: "Dây Loa âm (-) (Đen)", desc: "MAX98357A [-] ──► Loa hộp 8Ω–2W [-]", arc: 11 },

    // --- 3 NÚT BẤM VẬT LÝ ---
    { id: "btn_volp", group: "btn", from: "BTN_VOLP", to: "ESP_IO40", color: 0x22c55e, label: "Nút Tăng âm VOL+ (Xanh lá)", desc: "Phím VOL+ ──► ESP32-S3 [GPIO 40]", via: [[40, 15, -12], [-8, 15, -14]] },
    { id: "btn_volm", group: "btn", from: "BTN_VOLM", to: "ESP_IO39", color: 0x38bdf8, label: "Nút Giảm âm VOL- (Xanh dương)", desc: "Phím VOL- ──► ESP32-S3 [GPIO 39]", via: [[46, 17, -14], [-4, 17, -14]] },
    { id: "btn_wake", group: "btn", from: "BTN_WAKE", to: "ESP_IO47", color: 0xfacc15, label: "Nút Wake / Tắt chuông / Pomodoro (Vàng)", desc: "Phím WAKE ──► ESP32-S3 [GPIO 47]", via: [[54, 15, -10], [20, 15, -12]] },
    { id: "btn_gnd", group: "btn", from: "BTN_GND", to: "ESP_GND_T2", color: 0x64748b, label: "Mass chung 3 phím (Đen)", desc: "Chân chung 3 phím ──► ESP32-S3 [GND]", via: [[42, 12, -26], [34, 12, -12]] },

    // --- NGUỒN CÓ PIN (CHỈ HIỆN Ở OPTION CÓ PIN) ---
    { id: "bat_pos", group: "power", mode: "battery", from: "BAT_POS", to: "TP_BP", color: 0xef4444, label: "Dây dương Pin LiPo B+ (Đỏ)", desc: "Pin LiPo 3.7V 3000mAh [+] ──► TP4056 [B+]", arc: 9 },
    { id: "bat_neg", group: "power", mode: "battery", from: "BAT_NEG", to: "TP_BM", color: 0x64748b, label: "Dây âm Pin LiPo B- (Đen)", desc: "Pin LiPo 3.7V 3000mAh [-] ──► TP4056 [B-]", arc: 9 },
    { id: "tp_sw", group: "power", mode: "battery", from: "TP_OUTP", to: "SW_IN", color: 0xef4444, label: "Nguồn dương qua Công tắc (Đỏ)", desc: "TP4056 [OUT+] ──► Công tắc ON/OFF [IN]", arc: 8 },
    { id: "sw_bst", group: "power", mode: "battery", from: "SW_OUT", to: "BST_INP", color: 0xef4444, label: "Công tắc sang Boost 5V (Đỏ)", desc: "Công tắc ON/OFF [OUT] ──► Boost 5V [IN+]", arc: 9 },
    { id: "tp_bst_gnd", group: "power", mode: "battery", from: "TP_OUTM", to: "BST_INM", color: 0x64748b, label: "Mass TP4056 sang Boost (Đen)", desc: "TP4056 [OUT-] ──► Boost 5V [IN-]", via: [[72, 10, 68], [84, 10, 44]] },
    { id: "bst_5v_esp", group: "power", mode: "battery", from: "BST_5V", to: "ESP_5V", color: 0xef4444, label: "Nguồn 5V ổn định cấp ESP32 (Đỏ)", desc: "Boost 5V [5V+] ──► ESP32-S3 [5Vin] & MAX98357A [Vin]", via: [[52, 16, 22]] },
    { id: "bst_gnd_esp", group: "power", mode: "battery", from: "BST_GND", to: "ESP_GND_B", color: 0x64748b, label: "Mass 5V cấp ESP32 (Đen)", desc: "Boost 5V [GND] ──► ESP32-S3 [GND]", via: [[52, 12, 30]] },
  ];

  WIRE_SPECS.forEach(createWire);

  // =========================================================================
  // 5. TRẠNG THÁI OPTION (CÓ PIN / KHÔNG PIN, LỌC KHỐI, NHÃN, KHUNG VỎ 3D)
  // =========================================================================
  let currentPowerMode = "battery";
  let currentFocusGroup = "all";
  let showPinLabels = true;
  let showCaseXray = false;
  let camAnim = null;

  const CAMERA_VIEWS = {
    all: { pos: new THREE.Vector3(0, 152, 142), target: new THREE.Vector3(0, 4, 8) },
    top: { pos: new THREE.Vector3(0, 215, 14), target: new THREE.Vector3(-4, 0, 8) },
    tft: { pos: new THREE.Vector3(12, 74, 10), target: new THREE.Vector3(6, 4, -44) },
    mic: { pos: new THREE.Vector3(-48, 66, 12), target: new THREE.Vector3(-48, 4, -28) },
    amp: { pos: new THREE.Vector3(-68, 76, 86), target: new THREE.Vector3(-66, 4, 34) },
    btn: { pos: new THREE.Vector3(60, 66, 28), target: new THREE.Vector3(54, 4, -18) },
    power: { pos: new THREE.Vector3(34, 88, 134), target: new THREE.Vector3(34, 4, 56) },
  };

  function updateWireVisibility() {
    wireRecords.forEach((w) => {
      const activeByMode =
        w.mode === "all" ||
        (w.mode === "battery" && currentPowerMode === "battery") ||
        (w.mode === "usb" && currentPowerMode === "usb");
      w.mesh.visible = activeByMode;
      if (!activeByMode) return;

      const highlighted = currentFocusGroup === "all" || w.group === currentFocusGroup;
      w.mat.opacity = highlighted ? 1.0 : 0.13;
      w.mat.emissiveIntensity = highlighted ? (currentFocusGroup === "all" ? 0.14 : 0.42) : 0.02;
    });
  }

  function renderPinoutTable() {
    if (!tableBodyEl) return;
    const rows = WIRE_SPECS.filter((w) => {
      const modeOk = w.mode === "all" || !w.mode || w.mode === currentPowerMode;
      const grpOk = currentFocusGroup === "all" || w.group === currentFocusGroup;
      return modeOk && grpOk;
    });

    let html = "";
    if (currentPowerMode === "usb" && (currentFocusGroup === "all" || currentFocusGroup === "power")) {
      html += `<tr>
        <td><span class="wire-dot" style="background:#facc15;"></span><strong>Nguồn USB-C 5V</strong></td>
        <td>Cáp USB-C 5V–2A ──► Cổng USB-C bên phải ESP32-S3 (bỏ Pin LiPo, TP4056, Công tắc &amp; Boost 5V)</td>
      </tr>`;
    }
    rows.forEach((r) => {
      const hex = "#" + r.color.toString(16).padStart(6, "0");
      html += `<tr data-wire-id="${r.id}">
        <td><span class="wire-dot" style="background:${hex};"></span><strong>${r.label}</strong></td>
        <td>${r.desc}</td>
      </tr>`;
    });
    tableBodyEl.innerHTML = html;
  }

  function animateCameraTo(viewKey) {
    const preset = CAMERA_VIEWS[viewKey] || CAMERA_VIEWS.all;
    camAnim = { pos: preset.pos.clone(), target: preset.target.clone() };
  }

  window.setWiringPowerMode = function (mode, btnEl) {
    currentPowerMode = mode === "usb" ? "usb" : "battery";
    batteryGroup.visible = currentPowerMode === "battery";
    usbDirectGroup.visible = currentPowerMode === "usb";

    document.querySelectorAll("[data-power-mode]").forEach((b) => b.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");

    if (modeHintEl) {
      modeHintEl.textContent =
        currentPowerMode === "battery"
          ? "Chế độ Có Pin (Di động): Pin LiPo 3.7V 3000mAh → Mạch sạc TP4056 → Công tắc ON/OFF → Boost 5V → cấp 5V cho ESP32-S3 & MAX98357A."
          : "Chế độ Không Pin (Để bàn): Cắm thẳng cáp USB-C 5V–2A vào ESP32-S3, lược bỏ hoàn toàn Pin LiPo, TP4056, Công tắc và Boost 5V.";
    }
    updateWireVisibility();
    renderPinoutTable();
  };

  window.setWiringFocus = function (groupKey, btnEl) {
    currentFocusGroup = groupKey || "all";
    document.querySelectorAll("[data-wiring-focus]").forEach((b) => b.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");
    updateWireVisibility();
    renderPinoutTable();
    animateCameraTo(currentFocusGroup);
  };

  window.zoomWiring3D = function (factor) {
    const dir = camera.position.clone().sub(controls.target);
    const nextLen = THREE.MathUtils.clamp(dir.length() * factor, controls.minDistance, controls.maxDistance);
    dir.setLength(nextLen);
    camera.position.copy(controls.target).add(dir);
    controls.update();
  };

  window.setWiringTopView = function () {
    animateCameraTo("top");
  };

  window.resetWiring3D = function () {
    currentFocusGroup = "all";
    document.querySelectorAll("[data-wiring-focus]").forEach((b) => {
      b.classList.toggle("active", b.dataset.wiringFocus === "all");
    });
    updateWireVisibility();
    renderPinoutTable();
    animateCameraTo("all");
  };

  window.toggleWiringPinLabels = function (btnEl) {
    showPinLabels = !showPinLabels;
    allPinSprites.forEach((sp) => (sp.visible = showPinLabels));
    if (btnEl) {
      btnEl.classList.toggle("active", showPinLabels);
      btnEl.textContent = showPinLabels ? "🏷️ Ẩn nhãn GPIO" : "🏷️ Hiện nhãn GPIO";
    }
  };

  window.toggleWiringCaseXray = function (btnEl) {
    showCaseXray = !showCaseXray;
    if (showCaseXray) loadCaseXrayOnce();
    caseXrayGroup.visible = showCaseXray;
    if (btnEl) {
      btnEl.classList.toggle("active", showCaseXray);
      btnEl.textContent = showCaseXray ? "🧊 Ẩn vỏ In 3D" : "🧊 Hiện vỏ In 3D (X-Ray)";
    }
  };

  // =========================================================================
  // 6. TƯƠNG TÁC HOVER / CLICK SOI TỪNG DÂY & THIẾT BỊ
  // =========================================================================
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let lastHovered = null;

  function pickAtEvent(ev) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    const valid = hits.find((h) => {
      let o = h.object;
      while (o) {
        if (!o.visible) return false;
        o = o.parent;
      }
      return true;
    });
    return valid ? valid.object : null;
  }

  renderer.domElement.addEventListener("pointermove", (ev) => {
    const hit = pickAtEvent(ev);
    renderer.domElement.style.cursor = hit ? "pointer" : "grab";
    if (hit !== lastHovered) {
      lastHovered = hit;
      if (hit && hit.userData.inspectInfo && inspectorEl) {
        const { title, detail } = hit.userData.inspectInfo;
        inspectorEl.innerHTML = `<strong>🔎 ${title}</strong><span>${detail}</span>`;
      }
    }
  });

  renderer.domElement.addEventListener("click", (ev) => {
    const hit = pickAtEvent(ev);
    if (hit && hit.userData.inspectInfo && inspectorEl) {
      const { title, detail } = hit.userData.inspectInfo;
      inspectorEl.innerHTML = `<strong>📌 ${title}</strong><span>${detail}</span>`;
    }
  });

  controls.addEventListener("start", () => {
    camAnim = null;
  });

  // =========================================================================
  // 7. VÒNG LẶP RENDER & RESIZE
  // =========================================================================
  updateWireVisibility();
  renderPinoutTable();

  function resize() {
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  new ResizeObserver(resize).observe(stage);

  function animate() {
    requestAnimationFrame(animate);
    if (camAnim) {
      camera.position.lerp(camAnim.pos, 0.09);
      controls.target.lerp(camAnim.target, 0.09);
      if (camera.position.distanceTo(camAnim.pos) < 0.8 && controls.target.distanceTo(camAnim.target) < 0.8) {
        camAnim = null;
      }
    }
    controls.update();
    renderer.render(scene, camera);
  }
  animate();
}
