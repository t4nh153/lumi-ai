import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const stage = document.getElementById("wiring3dStage");
if (stage) {
  const inspectorEl = document.getElementById("wiring3dInspector");
  const tableBodyEl = document.getElementById("wiring3dTableBody");
  const modeHintEl = document.getElementById("wiring3dModeHint");

  // =========================================================================
  // 1. KHỞI TẠO SCENE, CAMERA, RENDERER & ORBITCONTROLS (ZOOM SÁT + PAN)
  // =========================================================================
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);

  const camera = new THREE.PerspectiveCamera(
    38,
    Math.max(1, stage.clientWidth) / Math.max(1, stage.clientHeight),
    0.5,
    1200
  );
  camera.position.set(0, 142, 138);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  stage.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = true; // Cho phép kéo chuột phải (hoặc 2 ngón) để dịch chuyển tới từng chân
  controls.panSpeed = 0.9;
  controls.zoomSpeed = 1.2;
  controls.minDistance = 24; // Phóng to cực sát để đọc rõ từng chân GPIO
  controls.maxDistance = 320;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(0, 4, 0);

  // Ánh sáng bàn kỹ thuật điện tử
  const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.1);
  hemiLight.position.set(0, 200, 0);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
  dirLight.position.set(90, 180, 110);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 20;
  dirLight.shadow.camera.far = 450;
  const sd = 140;
  dirLight.shadow.camera.left = -sd;
  dirLight.shadow.camera.right = sd;
  dirLight.shadow.camera.top = sd;
  dirLight.shadow.camera.bottom = -sd;
  dirLight.shadow.bias = -0.0004;
  scene.add(dirLight);

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
  fillLight.position.set(-120, 90, -100);
  scene.add(fillLight);

  // Bàn kỹ thuật màu xanh thẫm + lưới chuẩn PCB
  const deskGeo = new THREE.PlaneGeometry(360, 260);
  const deskMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.85,
    metalness: 0.08,
  });
  const desk = new THREE.Mesh(deskGeo, deskMat);
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = 0;
  desk.receiveShadow = true;
  scene.add(desk);

  const grid = new THREE.GridHelper(320, 32, 0x334155, 0x1e293b);
  grid.position.y = 0.06;
  scene.add(grid);

  // =========================================================================
  // 2. HÀM TIỆN ÍCH TẠO NHÃN 3D SẮC NÉT (SPRITE) & CHÂN CẮM HEADER
  // =========================================================================
  const allPinSprites = [];
  const allDeviceSprites = [];
  const interactiveMeshes = [];
  const wireRecords = [];

  function makeLabelSprite(text, opts = {}) {
    const {
      bg = "rgba(15, 23, 42, 0.92)",
      border = "#38bdf8",
      color = "#f8fafc",
      fontSize = 26,
      padX = 16,
      padY = 8,
      scale = 0.14,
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
    const r = 10;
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
    sprite.renderOrder = 20;
    return sprite;
  }

  function makeBox(w, h, d, color, roughness = 0.45, metalness = 0.15) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness, metalness })
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // Tạo chân header mạ vàng + nhãn chân nhỏ khi zoom sát
  const pinMatGold = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.25,
    metalness: 0.85,
  });
  const pinBaseMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });

  const pinRegistry = {}; // key -> THREE.Vector3 (tọa độ đầu chân để nối dây)

  function addPin(parentGroup, key, label, lx, ly, lz, labelOffset = [0, 3.8, 0], pinColor = "#fbbf24") {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.4, 2.1), pinBaseMat);
    base.position.set(lx, ly, lz);
    parentGroup.add(base);

    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 4.2, 10), pinMatGold);
    pin.position.set(lx, ly + 2.1, lz);
    pin.castShadow = true;
    parentGroup.add(pin);

    // Nhãn chân GPIO (nhỏ gọn, siêu sắc nét khi zoom)
    const sp = makeLabelSprite(label, {
      bg: "rgba(2, 6, 23, 0.88)",
      border: pinColor,
      color: "#f8fafc",
      fontSize: 22,
      padX: 8,
      padY: 4,
      scale: 0.082,
    });
    sp.position.set(lx + labelOffset[0], ly + 3.2 + labelOffset[1], lz + labelOffset[2]);
    parentGroup.add(sp);
    allPinSprites.push(sp);

    // Tính tọa độ world sau khi đặt parentGroup
    parentGroup.updateMatrixWorld(true);
    const worldPos = new THREE.Vector3(lx, ly + 4.0, lz).applyMatrix4(parentGroup.matrixWorld);
    pinRegistry[key] = worldPos;
    return worldPos;
  }

  function addDeviceBadge(parentGroup, title, subtitle, yOffset, borderColor = "#38bdf8") {
    const sp = makeLabelSprite(title, {
      bg: "rgba(15, 23, 42, 0.94)",
      border: borderColor,
      color: "#ffffff",
      fontSize: 28,
      padX: 16,
      padY: 8,
      scale: 0.135,
    });
    sp.position.set(0, yOffset, 0);
    parentGroup.add(sp);
    allDeviceSprites.push(sp);

    if (subtitle) {
      const sub = makeLabelSprite(subtitle, {
        bg: "rgba(30, 41, 59, 0.9)",
        border: "#475569",
        color: "#cbd5e1",
        fontSize: 20,
        padX: 12,
        padY: 5,
        scale: 0.1,
        bold: false,
      });
      sub.position.set(0, yOffset - 4.2, 0);
      parentGroup.add(sub);
      allDeviceSprites.push(sub);
    }
  }

  function registerDeviceHitbox(mesh, info) {
    mesh.userData.inspectInfo = info;
    interactiveMeshes.push(mesh);
  }

  // =========================================================================
  // 3. DỰNG CÁC KHỐI LINH KIỆN 3D CHI TIẾT
  // =========================================================================
  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  // --- A. ESP32-S3 N16R8 DEVKITC-1 (TRUNG TÂM) ---
  const espGroup = new THREE.Group();
  espGroup.position.set(0, 1.5, 4);
  rootGroup.add(espGroup);

  const espPcb = makeBox(32, 2.2, 62, 0x111827, 0.5, 0.2);
  espGroup.add(espPcb);
  registerDeviceHitbox(espPcb, {
    title: "ESP32-S3 N16R8 DevKitC-1 (Vi điều khiển trung tâm)",
    detail: "16MB Flash • 8MB PSRAM • Wi-Fi/BLE • 2 cổng USB-C • Kết nối I2S (Mic & Amply), SPI (TFT 1.54\") và 3 nút bấm.",
  });

  // Vỏ kim loại module Wi-Fi ESP32-S3-WROOM-1
  const espCan = makeBox(18, 3.2, 21, 0xcbd5e1, 0.25, 0.85);
  espCan.position.set(0, 2.6, -16);
  espGroup.add(espCan);

  // Anten PCB trên đỉnh
  const espAnt = makeBox(18, 1.2, 6, 0x1e293b, 0.6, 0.1);
  espAnt.position.set(0, 1.4, -29);
  espGroup.add(espAnt);

  // 2 cổng USB-C phía dưới (COM & USB)
  const usb1 = makeBox(9, 3.2, 7.5, 0x94a3b8, 0.25, 0.85);
  usb1.position.set(-7, 2.5, 29);
  espGroup.add(usb1);
  const usb2 = makeBox(9, 3.2, 7.5, 0x94a3b8, 0.25, 0.85);
  usb2.position.set(7, 2.5, 29);
  espGroup.add(usb2);

  // Đèn LED RGB GPIO48 (sáng xanh lục nhẹ)
  const ledRgb = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.6, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.9 })
  );
  ledRgb.position.set(0, 1.8, 12);
  espGroup.add(ledRgb);

  addDeviceBadge(espGroup, "ESP32-S3 N16R8", "Vi điều khiển trung tâm (16MB / 8MB)", 18, "#38bdf8");

  // Các chân sử dụng bên TRÁI ESP32-S3 (x = -13.5)
  const leftPins = [
    ["ESP_3V3", "3V3", -23, "#ef4444"],
    ["ESP_IO4", "IO4", -17, "#2dd4bf"],
    ["ESP_IO5", "IO5", -11.5, "#facc15"],
    ["ESP_IO6", "IO6", -6, "#c084fc"],
    ["ESP_IO7", "IO7", -0.5, "#4ade80"],
    ["ESP_IO15", "IO15", 5, "#fb923c"],
    ["ESP_IO16", "IO16", 10.5, "#60a5fa"],
    ["ESP_IO17", "IO17", 16, "#f59e0b"],
    ["ESP_5V", "5V", 21.5, "#ef4444"],
    ["ESP_GND_L", "GND", 26.5, "#94a3b8"],
  ];
  leftPins.forEach(([k, lbl, z, col]) => addPin(espGroup, k, lbl, -13.5, 1.5, z, [-3.4, 0.6, 0], col));

  // Các chân sử dụng bên PHẢI ESP32-S3 (x = +13.5)
  const rightPins = [
    ["ESP_GND_R", "GND", -23, "#94a3b8"],
    ["ESP_IO1", "IO1", -16.5, "#4ade80"],
    ["ESP_IO2", "IO2", -10.5, "#c084fc"],
    ["ESP_IO42", "IO42", -4.5, "#facc15"],
    ["ESP_IO41", "IO41", 1.5, "#60a5fa"],
    ["ESP_IO40", "IO40", 8.5, "#4ade80"],
    ["ESP_IO39", "IO39", 14.5, "#38bdf8"],
    ["ESP_IO47", "IO47", 20.5, "#facc15"],
    ["ESP_GND_R2", "GND", 26.5, "#94a3b8"],
  ];
  rightPins.forEach(([k, lbl, z, col]) => addPin(espGroup, k, lbl, 13.5, 1.5, z, [3.4, 0.6, 0], col));

  // --- B. MÀN HÌNH TFT 1.54" ST7789 (PHÍA PHẢI TRÊN) ---
  const tftGroup = new THREE.Group();
  tftGroup.position.set(66, 1.5, -24);
  rootGroup.add(tftGroup);

  const tftPcb = makeBox(38, 2.0, 44, 0x1d4ed8, 0.45, 0.15);
  tftGroup.add(tftPcb);
  registerDeviceHitbox(tftPcb, {
    title: "Màn hình TFT 1.54\" ST7789 (240×240 IPS SPI)",
    detail: "VCC→3V3 | GND→GND | SCL→GPIO42 | SDA→GPIO41 | RST→GPIO2 | DC→GPIO1 | BLK→GPIO17",
  });

  // Mặt kính màn hình hiển thị giao diện LUMI thật bằng CanvasTexture
  const scrCanvas = document.createElement("canvas");
  scrCanvas.width = 256;
  scrCanvas.height = 256;
  const sctx = scrCanvas.getContext("2d");
  sctx.fillStyle = "#070b14";
  sctx.fillRect(0, 0, 256, 256);
  sctx.fillStyle = "#0f172a";
  sctx.fillRect(0, 0, 256, 36);
  sctx.fillStyle = "#38bdf8";
  sctx.font = "700 18px sans-serif";
  sctx.fillText("LUMI • Đang giảng", 16, 24);
  sctx.fillStyle = "#6ee7b7";
  sctx.font = "600 16px sans-serif";
  sctx.fillText("★ Công thức chuẩn SGK:", 16, 68);
  sctx.fillStyle = "#facc15";
  sctx.font = "700 22px monospace";
  sctx.fillText("Δ = b² - 4ac", 16, 112);
  sctx.fillStyle = "#38bdf8";
  sctx.fillText("CH3COOCH2CH3", 16, 154);
  sctx.fillStyle = "#f8fafc";
  sctx.font = "600 17px sans-serif";
  sctx.fillText("g = 9,8 m/s² • 220 V", 16, 200);
  const scrTex = new THREE.CanvasTexture(scrCanvas);
  scrTex.colorSpace = THREE.SRGBColorSpace;
  const tftScreen = new THREE.Mesh(
    new THREE.BoxGeometry(31, 1.2, 31),
    new THREE.MeshStandardMaterial({ map: scrTex, roughness: 0.2, metalness: 0.1 })
  );
  tftScreen.position.set(0, 1.5, 2.5);
  tftGroup.add(tftScreen);
  registerDeviceHitbox(tftScreen, {
    title: "Màn hình TFT 1.54\" ST7789 (240×240 IPS SPI)",
    detail: "Hiển thị lời giảng, công thức Toán-Lý-Hóa, Pomodoro 25/5 và thời tiết.",
  });

  addDeviceBadge(tftGroup, "TFT 1.54\" ST7789", "240×240 IPS • Giao tiếp SPI", 16, "#60a5fa");

  const tftPins = [
    ["TFT_GND", "GND", -14.5, "#94a3b8"],
    ["TFT_VCC", "VCC", -9.6, "#ef4444"],
    ["TFT_SCL", "SCL", -4.8, "#facc15"],
    ["TFT_SDA", "SDA", 0, "#60a5fa"],
    ["TFT_RST", "RST", 4.8, "#c084fc"],
    ["TFT_DC", "DC", 9.6, "#4ade80"],
    ["TFT_BLK", "BLK", 14.5, "#f59e0b"],
  ];
  tftPins.forEach(([k, lbl, x, col]) => addPin(tftGroup, k, lbl, x, 1.4, -18.8, [0, 0.6, -2.5], col));

  // --- C. MICRO KỸ THUẬT SỐ INMP441 (PHÍA TRÁI TRÊN) ---
  const micGroup = new THREE.Group();
  micGroup.position.set(-64, 1.5, -30);
  rootGroup.add(micGroup);

  const micPcb = new THREE.Mesh(
    new THREE.CylinderGeometry(12.5, 12.5, 2.2, 32),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.25 })
  );
  micPcb.castShadow = true;
  micPcb.receiveShadow = true;
  micGroup.add(micPcb);
  registerDeviceHitbox(micPcb, {
    title: "Micro I2S INMP441 (ADC 24-bit)",
    detail: "VDD→3V3 | GND→GND | L/R→GND (Kênh trái) | WS→GPIO4 | SCK→GPIO5 | SD→GPIO6",
  });

  // Lỗ thu âm MEMS vàng ở tâm
  const micRing = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.4, 2.6, 20),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 })
  );
  micGroup.add(micRing);

  addDeviceBadge(micGroup, "Micro INMP441", "I2S 24-bit • Chống nhiễu", 15, "#2dd4bf");

  addPin(micGroup, "MIC_VDD", "VDD", -7.5, 1.4, -4.5, [-2.5, 0.5, 0], "#ef4444");
  addPin(micGroup, "MIC_GND", "GND", -7.5, 1.4, 0, [-2.5, 0.5, 0], "#94a3b8");
  addPin(micGroup, "MIC_LR", "L/R", -7.5, 1.4, 4.5, [-2.5, 0.5, 0], "#94a3b8");
  addPin(micGroup, "MIC_WS", "WS", 7.5, 1.4, -4.5, [2.5, 0.5, 0], "#2dd4bf");
  addPin(micGroup, "MIC_SCK", "SCK", 7.5, 1.4, 0, [2.5, 0.5, 0], "#facc15");
  addPin(micGroup, "MIC_SD", "SD", 7.5, 1.4, 4.5, [2.5, 0.5, 0], "#c084fc");

  // --- D. AMPLY MAX98357A + LOA 8Ω-2W (PHÍA TRÁI DƯỚI) ---
  const ampGroup = new THREE.Group();
  ampGroup.position.set(-60, 1.5, 18);
  rootGroup.add(ampGroup);

  const ampPcb = makeBox(24, 2.2, 26, 0x6d28d9, 0.45, 0.2);
  ampGroup.add(ampPcb);
  registerDeviceHitbox(ampPcb, {
    title: "Amply Class-D MAX98357A (3W I2S)",
    detail: "VIN→5V | GND→GND | DIN→GPIO7 | BCLK→GPIO15 | LRC→GPIO16 | SPK+/SPK-→Loa 8Ω–2W",
  });

  // Chip IC MAX98357A + Terminal xanh nối loa
  const ampIc = makeBox(6.5, 1.4, 6.5, 0x111827, 0.4, 0.3);
  ampIc.position.set(1, 1.6, 0);
  ampGroup.add(ampIc);
  const spkTerm = makeBox(6, 5.5, 10, 0x16a34a, 0.5, 0.1);
  spkTerm.position.set(-8.5, 3.6, 0);
  ampGroup.add(spkTerm);

  addDeviceBadge(ampGroup, "Amply MAX98357A", "Class-D 3W • I2S Audio Out", 16, "#a855f7");

  addPin(ampGroup, "AMP_DIN", "DIN", 9.5, 1.4, -9.5, [2.8, 0.5, 0], "#4ade80");
  addPin(ampGroup, "AMP_BCLK", "BCLK", 9.5, 1.4, -4.5, [2.8, 0.5, 0], "#fb923c");
  addPin(ampGroup, "AMP_LRC", "LRC", 9.5, 1.4, 0.5, [2.8, 0.5, 0], "#60a5fa");
  addPin(ampGroup, "AMP_VIN", "VIN", 9.5, 1.4, 5.5, [2.8, 0.5, 0], "#ef4444");
  addPin(ampGroup, "AMP_GND", "GND", 9.5, 1.4, 10.2, [2.8, 0.5, 0], "#94a3b8");
  addPin(ampGroup, "AMP_SPKP", "SPK+", -8.5, 5.4, -2.5, [-2.5, 1.2, 0], "#ef4444");
  addPin(ampGroup, "AMP_SPKM", "SPK-", -8.5, 5.4, 2.5, [-2.5, 1.2, 0], "#94a3b8");

  // Loa 8Ω–2W bên trái ngoài cùng
  const spkGroup = new THREE.Group();
  spkGroup.position.set(-96, 5.0, 18);
  rootGroup.add(spkGroup);

  const spkBody = new THREE.Mesh(
    new THREE.CylinderGeometry(14, 10.5, 9.5, 32),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.3 })
  );
  spkBody.castShadow = true;
  spkGroup.add(spkBody);
  registerDeviceHitbox(spkBody, {
    title: "Loa toàn dải 8Ω – 2W (Đường kính 40mm)",
    detail: "Đấu trực tiếp 2 dây (+) và (-) vào cọc SPK+ / SPK- của mạch MAX98357A.",
  });

  const spkCone = new THREE.Mesh(
    new THREE.CylinderGeometry(11.5, 5.5, 2.0, 32),
    new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.8 })
  );
  spkCone.position.y = 4.5;
  spkGroup.add(spkCone);
  addDeviceBadge(spkGroup, "Loa 8Ω – 2W", "Phát giọng giảng & nhạc", 14, "#fb923c");
  addPin(spkGroup, "SPK_POS", "+", 11.5, -2.5, -2.5, [0, 1.0, -2], "#ef4444");
  addPin(spkGroup, "SPK_NEG", "-", 11.5, -2.5, 2.5, [0, 1.0, 2], "#94a3b8");

  // --- E. CỤM 3 NÚT BẤM VẬT LÝ (PHÍA PHẢI DƯỚI) ---
  const btnGroup = new THREE.Group();
  btnGroup.position.set(66, 1.5, 26);
  rootGroup.add(btnGroup);

  const btnBoard = makeBox(38, 1.8, 22, 0x0f766e, 0.5, 0.15);
  btnGroup.add(btnBoard);
  registerDeviceHitbox(btnBoard, {
    title: "Cụm 3 nút nhấn vật lý (WAKE / VOL+ / VOL-)",
    detail: "WAKE→GPIO47 | VOL+→GPIO40 | VOL-→GPIO39 | Chân chung còn lại nối GND.",
  });

  const btnSpecs = [
    { name: "VOL+", x: -12, capColor: 0x22c55e, pinKey: "BTN_VOLP", pinLbl: "VOL+" },
    { name: "VOL-", x: 0, capColor: 0x38bdf8, pinKey: "BTN_VOLM", pinLbl: "VOL-" },
    { name: "WAKE", x: 12, capColor: 0xfacc15, pinKey: "BTN_WAKE", pinLbl: "WAKE" },
  ];
  btnSpecs.forEach((b) => {
    const housing = makeBox(7.2, 3.2, 7.2, 0xe2e8f0, 0.4, 0.3);
    housing.position.set(b.x, 2.5, -1.5);
    btnGroup.add(housing);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.4, 2.6, 18),
      new THREE.MeshStandardMaterial({ color: b.capColor, roughness: 0.35 })
    );
    cap.position.set(b.x, 4.8, -1.5);
    btnGroup.add(cap);
    addPin(btnGroup, b.pinKey, b.pinLbl, b.x, 1.2, 7.5, [0, 0.5, 2.6], "#facc15");
  });
  addPin(btnGroup, "BTN_GND", "GND", -15.5, 1.2, -7.5, [-2.5, 0.5, 0], "#94a3b8");
  addDeviceBadge(btnGroup, "Phím Wake / Vol+ / Vol-", "GPIO 47 • 40 • 39 + GND", 15, "#34d399");

  // --- F1. OPTION 1: CỤM NGUỒN CÓ PIN (PIN 3.7V + TP4056 + CÔNG TẮC + BOOST 5V) ---
  const batteryGroup = new THREE.Group();
  rootGroup.add(batteryGroup);

  // Pin Li-ion 18650 3.7V
  const batCellGroup = new THREE.Group();
  batCellGroup.position.set(-56, 6.5, 62);
  batteryGroup.add(batCellGroup);

  const cellBody = new THREE.Mesh(
    new THREE.CylinderGeometry(6.2, 6.2, 38, 28),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3, metalness: 0.35 })
  );
  cellBody.rotation.z = Math.PI / 2;
  cellBody.castShadow = true;
  batCellGroup.add(cellBody);
  registerDeviceHitbox(cellBody, {
    title: "Pin Lithium 3.7V (18650 / LiPo 2000mAh)",
    detail: "Cấp nguồn di động 4–6 giờ. Nối cực B+ (Đỏ) và B- (Đen) vào mạch sạc bảo vệ TP4056.",
  });

  const cellPosCap = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.6, 2.2, 18),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
  );
  cellPosCap.rotation.z = Math.PI / 2;
  cellPosCap.position.x = 20;
  batCellGroup.add(cellPosCap);

  addDeviceBadge(batCellGroup, "Pin Li-ion 3.7V", "2000mAh • Dùng di động", 13, "#60a5fa");
  addPin(batCellGroup, "BAT_POS", "B+", 19.5, 0, -2.8, [0, 1.5, -2.5], "#ef4444");
  addPin(batCellGroup, "BAT_NEG", "B-", -19.5, 0, -2.8, [0, 1.5, -2.5], "#94a3b8");

  // Mạch sạc bảo vệ TP4056 (USB-C)
  const tpGroup = new THREE.Group();
  tpGroup.position.set(-6, 1.5, 62);
  batteryGroup.add(tpGroup);

  const tpPcb = makeBox(24, 2.0, 16, 0x1e40af, 0.45, 0.2);
  tpGroup.add(tpPcb);
  registerDeviceHitbox(tpPcb, {
    title: "Mạch sạc & bảo vệ Pin TP4056 (USB-C)",
    detail: "Sạc pin qua cổng USB-C 5V, tự ngắt khi đầy 4.2V và bảo vệ xả cạn. B+/B- nối Pin, OUT+/OUT- qua công tắc tới Boost 5V.",
  });
  const tpUsb = makeBox(6.5, 2.8, 7.5, 0x94a3b8, 0.25, 0.85);
  tpUsb.position.set(0, 2.2, 6.2);
  tpGroup.add(tpUsb);
  addDeviceBadge(tpGroup, "Mạch sạc TP4056", "Sạc USB-C & bảo vệ pin", 14, "#38bdf8");
  addPin(tpGroup, "TP_BP", "B+", -9.5, 1.2, -4.5, [-2.5, 0.5, 0], "#ef4444");
  addPin(tpGroup, "TP_BM", "B-", -9.5, 1.2, 4.5, [-2.5, 0.5, 0], "#94a3b8");
  addPin(tpGroup, "TP_OUTP", "OUT+", 9.5, 1.2, -4.5, [2.8, 0.5, 0], "#ef4444");
  addPin(tpGroup, "TP_OUTM", "OUT-", 9.5, 1.2, 4.5, [2.8, 0.5, 0], "#94a3b8");

  // Công tắc nguồn trượt ON/OFF
  const swGroup = new THREE.Group();
  swGroup.position.set(24, 2.2, 57);
  batteryGroup.add(swGroup);
  const swBody = makeBox(11, 4.5, 7, 0x334155, 0.5, 0.3);
  swGroup.add(swBody);
  registerDeviceHitbox(swBody, {
    title: "Công tắc nguồn ON / OFF",
    detail: "Ngắt dây dương (+) giữa TP4056 [OUT+] và mạch tăng áp Boost 5V để tắt hẳn thiết bị khi không học.",
  });
  const swKnob = makeBox(3.5, 3.0, 3.5, 0xef4444, 0.35, 0.1);
  swKnob.position.set(2, 3.4, 0);
  swGroup.add(swKnob);
  addDeviceBadge(swGroup, "Công tắc ON/OFF", "Ngắt nguồn dương", 12, "#f87171");
  addPin(swGroup, "SW_IN", "IN", -3.8, 2.2, 0, [0, 0.8, 2.2], "#ef4444");
  addPin(swGroup, "SW_OUT", "OUT", 3.8, 2.2, 0, [0, 0.8, 2.2], "#ef4444");

  // Mạch tăng áp Boost 5V (MT3608 / 5V Step-Up)
  const boostGroup = new THREE.Group();
  boostGroup.position.set(56, 1.5, 62);
  batteryGroup.add(boostGroup);
  const boostPcb = makeBox(24, 2.0, 16, 0x065f46, 0.45, 0.2);
  boostGroup.add(boostPcb);
  registerDeviceHitbox(boostPcb, {
    title: "Mạch tăng áp Boost 5V (MT3608)",
    detail: "Nâng điện áp Pin 3.7V lên ổn định 5V cấp vào chân 5V của ESP32-S3 và VIN của amply MAX98357A.",
  });
  const inductor = makeBox(6.5, 4.0, 6.5, 0x334155, 0.4, 0.4);
  inductor.position.set(0, 3.0, 0);
  boostGroup.add(inductor);
  addDeviceBadge(boostGroup, "Boost 5V (MT3608)", "Nâng áp 3.7V → 5V ổn định", 14, "#34d399");
  addPin(boostGroup, "BST_INP", "IN+", -9.5, 1.2, -4.5, [-2.5, 0.5, 0], "#ef4444");
  addPin(boostGroup, "BST_INM", "IN-", -9.5, 1.2, 4.5, [-2.5, 0.5, 0], "#94a3b8");
  addPin(boostGroup, "BST_5V", "5V+", 9.5, 1.2, -4.5, [2.8, 0.5, 0], "#ef4444");
  addPin(boostGroup, "BST_GND", "GND", 9.5, 1.2, 4.5, [2.8, 0.5, 0], "#94a3b8");

  // --- F2. OPTION 2: BẢN KHÔNG PIN (CÁP USB-C 5V CẮM TRỰC TIẾP ESP32-S3) ---
  const usbDirectGroup = new THREE.Group();
  usbDirectGroup.visible = false;
  rootGroup.add(usbDirectGroup);

  const plugGroup = new THREE.Group();
  plugGroup.position.set(-7, 3.2, 54);
  usbDirectGroup.add(plugGroup);

  const plugBody = makeBox(11, 5.5, 18, 0xf8fafc, 0.35, 0.1);
  plugGroup.add(plugBody);
  registerDeviceHitbox(plugBody, {
    title: "Nguồn trực tiếp USB-C 5V – 2A (Bản Không Pin)",
    detail: "Cắm thẳng vào cổng USB-C của ESP32-S3 (dùng củ sạc điện thoại 5V-2A hoặc cổng USB máy tính). Không cần TP4056, Pin và Boost 5V.",
  });
  const plugNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.4, 14, 16),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
  );
  plugNeck.rotation.x = Math.PI / 2;
  plugNeck.position.set(0, 0, 15);
  plugGroup.add(plugNeck);

  const plugTip = makeBox(8.2, 2.8, 6.5, 0x94a3b8, 0.25, 0.85);
  plugTip.position.set(0, 0, -11.5);
  plugGroup.add(plugTip);

  addDeviceBadge(plugGroup, "Cáp USB-C 5V – 2A", "Cắm trực tiếp (Không dùng Pin)", 14, "#facc15");

  // =========================================================================
  // 4. VẼ DÂY NỐI 3D CONG TỰ NHIÊN (TubeGeometry + CatmullRomCurve3)
  // =========================================================================
  function createWire(spec) {
    const { id, group, mode = "all", from, to, color, label, desc, arc = 12, via = null } = spec;
    const p1 = pinRegistry[from];
    const p2 = pinRegistry[to];
    if (!p1 || !p2) return;

    const pts = [p1.clone()];
    pts.push(new THREE.Vector3(p1.x, p1.y + 3.5, p1.z));
    if (via && Array.isArray(via)) {
      via.forEach((v) => pts.push(new THREE.Vector3(v[0], v[1], v[2])));
    } else {
      const mid = p1.clone().lerp(p2, 0.5);
      mid.y = Math.max(p1.y, p2.y) + arc;
      pts.push(mid);
    }
    pts.push(new THREE.Vector3(p2.x, p2.y + 3.5, p2.z));
    pts.push(p2.clone());

    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 36, 0.72, 10, false);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.35,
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

    if (mode === "battery") {
      batteryGroup.add(mesh);
    } else if (mode === "usb") {
      usbDirectGroup.add(mesh);
    } else {
      rootGroup.add(mesh);
    }

    wireRecords.push({ id, group, mode, mesh, mat, baseColor: color, label, desc });
  }

  // Danh sách 100% dây nối chuẩn theo config.h của LUMI
  const WIRE_SPECS = [
    // --- MÀN HÌNH TFT 1.54" ST7789 ---
    { id: "tft_vcc", group: "tft", from: "TFT_VCC", to: "ESP_3V3", color: 0xef4444, label: "Nguồn TFT VCC (Đỏ)", desc: "TFT ST7789 [VCC] ──► ESP32-S3 [3V3]", via: [[56, 17, -46], [-13.5, 17, -46]] },
    { id: "tft_gnd", group: "tft", from: "TFT_GND", to: "ESP_GND_R", color: 0x64748b, label: "Mass TFT GND (Đen)", desc: "TFT ST7789 [GND] ──► ESP32-S3 [GND]", arc: 12 },
    { id: "tft_scl", group: "tft", from: "TFT_SCL", to: "ESP_IO42", color: 0xfacc15, label: "Xung nhịp SPI SCL (Vàng)", desc: "TFT ST7789 [SCL] ──► ESP32-S3 [GPIO 42]", via: [[44, 15, -36], [30, 15, -1]] },
    { id: "tft_sda", group: "tft", from: "TFT_SDA", to: "ESP_IO41", color: 0x3b82f6, label: "Dữ liệu SPI SDA/MOSI (Xanh dương)", desc: "TFT ST7789 [SDA] ──► ESP32-S3 [GPIO 41]", via: [[48, 17, -34], [32, 17, 5]] },
    { id: "tft_rst", group: "tft", from: "TFT_RST", to: "ESP_IO2", color: 0xa855f7, label: "Reset màn hình RST (Tím)", desc: "TFT ST7789 [RST] ──► ESP32-S3 [GPIO 2]", via: [[52, 19, -38], [28, 19, -6.5]] },
    { id: "tft_dc", group: "tft", from: "TFT_DC", to: "ESP_IO1", color: 0x22c55e, label: "Chọn Data/Command DC (Xanh lá)", desc: "TFT ST7789 [DC] ──► ESP32-S3 [GPIO 1]", via: [[56, 21, -40], [26, 21, -12.5]] },
    { id: "tft_blk", group: "tft", from: "TFT_BLK", to: "ESP_IO17", color: 0xf97316, label: "Đèn nền Backlight BLK (Cam)", desc: "TFT ST7789 [BLK] ──► ESP32-S3 [GPIO 17] (PWM điều chỉnh độ sáng)", via: [[78, 22, -48], [0, 24, -48], [-32, 20, 20]] },

    // --- MICRO INMP441 ---
    { id: "mic_vdd", group: "mic", from: "MIC_VDD", to: "ESP_3V3", color: 0xef4444, label: "Nguồn Micro VDD (Đỏ)", desc: "INMP441 [VDD] ──► ESP32-S3 [3V3]", via: [[-70, 16, -42], [-28, 16, -24]] },
    { id: "mic_gnd", group: "mic", from: "MIC_GND", to: "ESP_GND_L", color: 0x64748b, label: "Mass Micro GND (Đen)", desc: "INMP441 [GND] ──► ESP32-S3 [GND]", via: [[-80, 13, -18], [-38, 13, 30]] },
    { id: "mic_lr", group: "mic", from: "MIC_LR", to: "MIC_GND", color: 0x94a3b8, label: "Chọn kênh L/R (Xám)", desc: "INMP441 [L/R] ──► nối tắt sang [GND] để cố định kênh trái", arc: 6 },
    { id: "mic_ws", group: "mic", from: "MIC_WS", to: "ESP_IO4", color: 0x14b8a6, label: "I2S Word Select WS (Xanh ngọc)", desc: "INMP441 [WS] ──► ESP32-S3 [GPIO 4]", via: [[-42, 15, -34], [-26, 15, -13]] },
    { id: "mic_sck", group: "mic", from: "MIC_SCK", to: "ESP_IO5", color: 0xfacc15, label: "I2S Clock SCK (Vàng)", desc: "INMP441 [SCK] ──► ESP32-S3 [GPIO 5]", via: [[-40, 17, -29], [-26, 17, -7.5]] },
    { id: "mic_sd", group: "mic", from: "MIC_SD", to: "ESP_IO6", color: 0xa855f7, label: "I2S Data Out SD (Tím)", desc: "INMP441 [SD] ──► ESP32-S3 [GPIO 6]", via: [[-38, 19, -24], [-26, 19, -2]] },

    // --- AMPLY MAX98357A + LOA ---
    { id: "amp_din", group: "amp", from: "AMP_DIN", to: "ESP_IO7", color: 0x22c55e, label: "I2S Audio Data DIN (Xanh lá)", desc: "MAX98357A [DIN] ──► ESP32-S3 [GPIO 7]", via: [[-36, 15, 7], [-24, 15, 3.5]] },
    { id: "amp_bclk", group: "amp", from: "AMP_BCLK", to: "ESP_IO15", color: 0xf97316, label: "I2S Bit Clock BCLK (Cam)", desc: "MAX98357A [BCLK] ──► ESP32-S3 [GPIO 15]", via: [[-36, 17, 13], [-24, 17, 9]] },
    { id: "amp_lrc", group: "amp", from: "AMP_LRC", to: "ESP_IO16", color: 0x3b82f6, label: "I2S Left/Right Clock LRC (Xanh dương)", desc: "MAX98357A [LRC] ──► ESP32-S3 [GPIO 16]", via: [[-36, 19, 18], [-24, 19, 14.5]] },
    { id: "amp_vin", group: "amp", from: "AMP_VIN", to: "ESP_5V", color: 0xef4444, label: "Nguồn Amply VIN 5V (Đỏ)", desc: "MAX98357A [VIN] ──► Nguồn chung [5V]", via: [[-36, 14, 24], [-24, 14, 25.5]] },
    { id: "amp_gnd", group: "amp", from: "AMP_GND", to: "ESP_GND_L", color: 0x64748b, label: "Mass Amply GND (Đen)", desc: "MAX98357A [GND] ──► Mass chung [GND]", via: [[-36, 12, 30], [-24, 12, 30.5]] },
    { id: "spk_pos", group: "amp", from: "AMP_SPKP", to: "SPK_POS", color: 0xef4444, label: "Dây Loa dương SPK+ (Đỏ)", desc: "MAX98357A [SPK+] ──► Loa 8Ω–2W [+]", arc: 8 },
    { id: "spk_neg", group: "amp", from: "AMP_SPKM", to: "SPK_NEG", color: 0x475569, label: "Dây Loa âm SPK- (Đen)", desc: "MAX98357A [SPK-] ──► Loa 8Ω–2W [-]", arc: 8 },

    // --- 3 NÚT BẤM VẬT LÝ ---
    { id: "btn_volp", group: "btn", from: "BTN_VOLP", to: "ESP_IO40", color: 0x22c55e, label: "Nút Tăng âm lượng VOL+ (Xanh lá)", desc: "Phím VOL+ ──► ESP32-S3 [GPIO 40]", via: [[44, 14, 34], [26, 14, 12.5]] },
    { id: "btn_volm", group: "btn", from: "BTN_VOLM", to: "ESP_IO39", color: 0x38bdf8, label: "Nút Giảm âm lượng VOL- (Xanh dương)", desc: "Phím VOL- ──► ESP32-S3 [GPIO 39]", via: [[52, 16, 38], [28, 16, 18.5]] },
    { id: "btn_wake", group: "btn", from: "BTN_WAKE", to: "ESP_IO47", color: 0xfacc15, label: "Nút Wake / Tắt báo thức / Pomodoro (Vàng)", desc: "Phím WAKE ──► ESP32-S3 [GPIO 47]", via: [[60, 18, 42], [30, 18, 24.5]] },
    { id: "btn_gnd", group: "btn", from: "BTN_GND", to: "ESP_GND_R2", color: 0x64748b, label: "Mass chung 3 phím (Đen)", desc: "Chân chung 3 phím ──► ESP32-S3 [GND]", via: [[36, 11, 28]] },

    // --- NGUỒN CÓ PIN (CHỈ HIỆN Ở OPTION CÓ PIN) ---
    { id: "bat_pos", group: "power", mode: "battery", from: "BAT_POS", to: "TP_BP", color: 0xef4444, label: "Cực dương Pin B+ (Đỏ)", desc: "Pin Li-ion 3.7V [+] ──► TP4056 [B+]", arc: 10 },
    { id: "bat_neg", group: "power", mode: "battery", from: "BAT_NEG", to: "TP_BM", color: 0x64748b, label: "Cực âm Pin B- (Đen)", desc: "Pin Li-ion 3.7V [-] ──► TP4056 [B-]", via: [[-70, 12, 74], [-22, 12, 74]] },
    { id: "tp_sw", group: "power", mode: "battery", from: "TP_OUTP", to: "SW_IN", color: 0xef4444, label: "Nguồn dương qua Công tắc (Đỏ)", desc: "TP4056 [OUT+] ──► Công tắc nguồn [IN]", arc: 8 },
    { id: "sw_bst", group: "power", mode: "battery", from: "SW_OUT", to: "BST_INP", color: 0xef4444, label: "Công tắc sang Boost 5V (Đỏ)", desc: "Công tắc nguồn [OUT] ──► Boost 5V [IN+]", arc: 8 },
    { id: "tp_bst_gnd", group: "power", mode: "battery", from: "TP_OUTM", to: "BST_INM", color: 0x64748b, label: "Mass TP4056 sang Boost (Đen)", desc: "TP4056 [OUT-] ──► Boost 5V [IN-]", via: [[24, 9, 72]] },
    { id: "bst_5v_esp", group: "power", mode: "battery", from: "BST_5V", to: "ESP_5V", color: 0xef4444, label: "Nguồn 5V ổn định cấp ESP32 (Đỏ)", desc: "Boost 5V [5V+] ──► ESP32-S3 [5V] & MAX98357A [VIN]", via: [[76, 17, 50], [28, 17, 46], [-18, 17, 40]] },
    { id: "bst_gnd_esp", group: "power", mode: "battery", from: "BST_GND", to: "ESP_GND_R2", color: 0x64748b, label: "Mass 5V cấp ESP32 (Đen)", desc: "Boost 5V [GND] ──► ESP32-S3 [GND]", via: [[74, 12, 72], [32, 12, 42]] },
  ];

  WIRE_SPECS.forEach(createWire);

  // =========================================================================
  // 5. TRẠNG THÁI OPTION (CÓ PIN / KHÔNG PIN, LỌC KHỐI, NHÃN, CAMERA)
  // =========================================================================
  let currentPowerMode = "battery"; // "battery" | "usb"
  let currentFocusGroup = "all"; // "all" | "tft" | "mic" | "amp" | "btn" | "power"
  let showPinLabels = true;
  let camAnim = null;

  const CAMERA_VIEWS = {
    all: { pos: new THREE.Vector3(0, 142, 138), target: new THREE.Vector3(0, 4, 12) },
    top: { pos: new THREE.Vector3(0, 195, 16), target: new THREE.Vector3(0, 0, 12) },
    tft: { pos: new THREE.Vector3(46, 72, 24), target: new THREE.Vector3(38, 4, -14) },
    mic: { pos: new THREE.Vector3(-42, 72, 18), target: new THREE.Vector3(-38, 4, -18) },
    amp: { pos: new THREE.Vector3(-58, 76, 68), target: new THREE.Vector3(-56, 4, 18) },
    btn: { pos: new THREE.Vector3(48, 68, 76), target: new THREE.Vector3(42, 4, 24) },
    power: { pos: new THREE.Vector3(4, 86, 134), target: new THREE.Vector3(0, 4, 58) },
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
      w.mat.opacity = highlighted ? 1.0 : 0.14;
      w.mat.emissiveIntensity = highlighted ? (currentFocusGroup === "all" ? 0.15 : 0.42) : 0.02;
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
        <td>Cáp USB-C 5V–2A ──► Cổng USB-C của ESP32-S3 (không cần TP4056 / Pin / Boost 5V)</td>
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
    camAnim = {
      pos: preset.pos.clone(),
      target: preset.target.clone(),
    };
  }

  // API điều khiển gắn lên window cho các nút bấm trong index.html
  window.setWiringPowerMode = function (mode, btnEl) {
    currentPowerMode = mode === "usb" ? "usb" : "battery";
    batteryGroup.visible = currentPowerMode === "battery";
    usbDirectGroup.visible = currentPowerMode === "usb";

    document.querySelectorAll("[data-power-mode]").forEach((b) => b.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");

    if (modeHintEl) {
      modeHintEl.textContent =
        currentPowerMode === "battery"
          ? "Chế độ Có Pin (Di động): Pin Li-ion 3.7V → Mạch sạc TP4056 → Công tắc ON/OFF → Boost 5V → cấp 5V cho ESP32-S3 & MAX98357A."
          : "Chế độ Không Pin (Để bàn): Cắm thẳng cáp USB-C 5V–2A vào ESP32-S3, lược bỏ hoàn toàn Pin, TP4056, Công tắc và Boost 5V.";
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
      btnEl.textContent = showPinLabels ? "🏷️ Ẩn nhãn chân GPIO" : "🏷️ Hiện nhãn chân GPIO";
    }
  };

  // =========================================================================
  // 6. TƯƠNG TÁC CLICK / HOVER VÀO TỪNG DÂY HOẶC THIẾT BỊ ĐỂ XEM CHI TIẾT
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
  const ro = new ResizeObserver(resize);
  ro.observe(stage);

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
