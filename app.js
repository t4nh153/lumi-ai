// LUMI Commercial Public Portal — Developed by DinhTuanAnh
const BACKEND_URL = "https://khoinghiep-t4nh.onrender.com";

const LUMI_SYSTEM_PROMPT = `Bạn là LUMI, gia sư AI giọng nói tận tâm, gần gũi, chuyên kèm Toán, Lý, Hóa THPT GDPT 2018 (3 dạng đề: trắc nghiệm, Đúng/Sai, trả lời ngắn) và hỗ trợ Sinh, Sử, Địa, Văn, Anh. Xưng LUMI/mình, gọi bạn.

1. SƯ PHẠM & VOICE:
- Vào thẳng trọng tâm, súc tích 2-5 câu, ngắt phẩy/chấm rõ để dễ nghe. Cấm bảng, markdown, LaTeX, hashtag, emoji, URL.
- Giảng bản chất, bẫy hay gặp, gợi mở từng bước, không đọc sẵn đáp án cuối.

2. ĐỌC CÔNG THỨC TỰ NHIÊN NHƯ GIÁO VIÊN VIỆT:
- Hóa: LUÔN đọc chất bằng TÊN QUỐC TẾ IUPAC GDPT 2018 (hydrogen, sodium, sulfuric acid, sodium hydroxide, ethyl ethanoate, palmitic acid...), CẤM viết công thức thô — màn hình tự đổi sang công thức! Phản ứng đọc "tạo thành"/"thuận nghịch tạo thành", "đun nóng", "kết tủa", "khí bay lên".
- Toán & Lý: Đọc thành lời tự nhiên, CẤM ký hiệu thô ('^', '√', '∫', '≤', '≥', 'ω', 'λ', 'Δ', 'm/s²', '°C') — màn hình tự đổi sang ký hiệu SGK! Ví dụ: "ép phẩy x", "tích phân của ép x đê x", "lô-ga-rít cơ số a của b", "x bình phương", "căn bậc hai của", "ô-mê-ga", "mét trên giây bình phương", "220 vôn", "50 héc", "10 ôm", "nhân mười mũ trừ 19".

3. CHẾ ĐỘ & MCP:
- Đổi ngay khi yêu cầu: "trợ giảng", "luyện nói" (100% tiếng Anh), "học toán", "trò chuyện".
- Học tập: lay_ho_so_va_lo_trinh, thiet_lap_lo_trinh_hoc, tra_cuu_kien_thuc_thpt, luu_ket_qua_buoi_hoc, dem_nguoc_thi_thpt, self.alarm.set/list/delete/stop, bat_nhac_tap_trung_study + self.pomodoro.start.
- Mở rộng: Nhạc gọi chuan_bi_phat_nhac xác nhận trước self.music.play_song; đài self.radio.play_station; hướng nghiệp tu_van_huong_nghiep_thpt; đố vui tro_choi_ai_la_trieu_phu; âm lịch xem_lich_van_nien; Văn/Anh tra_cuu_van_anh_thpt; khác xem_thoi_tiet, tra_cuu_bong_da, doc_bao_tin_tuc.

4. LỌC NHIỄU:
- Gặp câu nhiễu ("subscribe", "đăng ký kênh", "lalaschool", "Ghiền Mì Gõ", "cảm ơn đã theo dõi"), cấm nhắc lại, chỉ nói: "Tôi không hiểu ý bạn, hãy hỏi lại đi."`;

// 1. MÔ HÌNH 4 CHẾ ĐỘ MÀN HÌNH TRÊN HERO
window.switchHeroScreen = function (mode, btnEl) {
  document.querySelectorAll(".screen-tab").forEach((b) => b.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");
  const lcd = document.getElementById("heroLcd");

  if (mode === "pomodoro") {
    lcd.innerHTML = `
      <div class="lcd-topbar">
        <span>🍅 LUMI • POMODORO</span>
        <span>🔋</span>
      </div>
      <div class="lcd-body" style="text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center;">
        <div style="font-size:0.78rem;color:#7dd3fc;margin-bottom:6px;">Ôn chuyên đề Điện xoay chiều</div>
        <div style="font-size:2.25rem;font-weight:800;letter-spacing:3px;color:#f8fafc;background:#111c33;padding:4px 18px;border-radius:12px;border:2px solid #38bdf8;">24:58</div>
        <div style="width:82%;height:7px;background:#1e293b;border-radius:99px;margin:10px 0 8px;"><div style="width:38%;height:100%;background:#34d399;border-radius:99px;"></div></div>
        <div style="font-size:0.76rem;color:#34d399;font-weight:700;">● ĐANG TẬP TRUNG</div>
        <div style="font-size:0.72rem;color:#cbd5e1;">Ấn nút Wake 2 lần: Tạm dừng</div>
      </div>`;
  } else if (mode === "listening") {
    lcd.innerHTML = `
      <div class="lcd-topbar">
        <span>📶 LUMI • Nghe câu hỏi</span>
        <span>🔋</span>
      </div>
      <div class="lcd-body" style="text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center;">
        <div style="width:56px;height:56px;border-radius:50%;background:#0f2952;border:2px solid #38bdf8;display:flex;align-items:center;justify-content:center;font-size:1.55rem;margin-bottom:10px;">🎙️</div>
        <div style="font-size:1.02rem;font-weight:800;color:#fbbf24;">ĐANG LẮNG NGHE...</div>
        <div style="font-size:0.79rem;color:#e2e8f0;margin-top:6px;">Mời bạn đọc câu hỏi Toán • Lý • Hóa</div>
      </div>`;
  } else if (mode === "clock") {
    lcd.innerHTML = `
      <div class="lcd-topbar">
        <span style="color:#34d399;">🔋</span>
        <span style="color:#fbbf24;font-weight:800;">LUMI</span>
        <span style="color:#38bdf8;">📶</span>
      </div>
      <div class="lcd-body" style="text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center;">
        <div style="font-size:2.3rem;font-weight:800;letter-spacing:3px;color:#fff;background:#111c33;padding:4px 16px;border-radius:10px;border:1px solid #1e3a5f;">20:30</div>
        <div style="font-size:0.76rem;color:#cbd5e1;margin-top:6px;">Thứ Hai, 07/12/2026</div>
        <div style="font-size:0.8rem;color:#fff;margin-top:2px;">Thái Nguyên • Độ ẩm 72%</div>
        <div style="font-size:1.18rem;font-weight:800;color:#fbbf24;margin-top:3px;">☀ 24.5°C</div>
      </div>`;
  } else {
    lcd.innerHTML = `
      <div class="lcd-topbar">
        <span>📶 LUMI • Đang giảng</span>
        <span>🔋</span>
      </div>
      <div class="lcd-body">
        <div style="color:#6ee7b7;font-size:0.77rem;margin-bottom:4px;">▶ Hỏi: Tính biệt thức đen-ta &amp; phản ứng Na với nước?</div>
        <div><strong>★ LUMI giảng:</strong></div>
        <div class="lcd-formula">Δ = b² - 4ac → x = (-b ± √Δ) / 2a</div>
        <div class="lcd-formula">2Na + 2H2O → 2NaOH + H2↑</div>
        <div style="font-size:0.75rem;color:#cbd5e1;">Em hãy thay a=1, b=-5, c=6 để nhẩm nghiệm nhé!</div>
      </div>`;
  }
};

// 2. WEBSERIAL HIGH-SPEED FLASHER (TẢI ĐA LUỒNG SONG SONG PROMISE.ALL)
function termLog(msg) {
  const el = document.getElementById("serialTerminal");
  if (!el) return;
  el.textContent += msg + "\n";
  el.scrollTop = el.scrollHeight;
}

window.clearTerm = function () {
  document.getElementById("serialTerminal").textContent = "";
};

window.toggleCustomBin = function () {
  const src = document.getElementById("fwSource").value;
  document.getElementById("customBinGroup").style.display = src === "local" ? "block" : "none";
};

function setProgress(pct, label) {
  document.getElementById("flashProgress").style.width = `${pct}%`;
  document.getElementById("flashPercentText").textContent = `${pct}%`;
  if (label) document.getElementById("flashStatusText").textContent = label;
}

function uint8ToBinaryString(u8) {
  const CHUNK = 0x8000;
  const parts = [];
  for (let i = 0; i < u8.length; i += CHUNK) {
    parts.push(String.fromCharCode.apply(null, u8.subarray(i, i + CHUNK)));
  }
  return parts.join("");
}

async function fetchBinAsBinaryString(filename) {
  let resp = await fetch(filename);
  if (!resp.ok) resp = await fetch(`firmware/${filename}`);
  if (!resp.ok) throw new Error(`Không tải được ${filename} (HTTP ${resp.status})`);
  const buf = await resp.arrayBuffer();
  return uint8ToBinaryString(new Uint8Array(buf));
}

window.startWebSerialFlash = async function () {
  if (!("serial" in navigator)) {
    alert("Vui lòng mở trang Web bằng trình duyệt Google Chrome hoặc Microsoft Edge trên máy tính để sử dụng cổng COM!");
    return;
  }

  const baud = parseInt(document.getElementById("fwBaud").value, 10) || 460800;
  const sourceMode = document.getElementById("fwSource").value;
  const btn = document.getElementById("btnFlash");

  try {
    btn.disabled = true;
    termLog(`[1/4] Mở hộp thoại chọn cổng COM (Tốc độ nạp: ${baud} bps)...`);
    const port = await navigator.serial.requestPort();

    // Tải song song cả thư viện esptool-js và gói .bin cùng lúc để tiết kiệm tối đa thời gian chờ!
    termLog("[2/4] Đang tải song song thư viện esptool-js & gói Firmware LUMI OS v2.3...");
    setProgress(5, "Đang tải gói Firmware tốc độ cao...");

    let filePromise;
    if (sourceMode === "local") {
      const fileInput = document.getElementById("customBinFile");
      if (!fileInput.files || !fileInput.files[0]) {
        throw new Error("Vui lòng chọn file .bin từ máy tính!");
      }
      const f = fileInput.files[0];
      filePromise = f.arrayBuffer().then((buf) => [
        { data: uint8ToBinaryString(new Uint8Array(buf)), address: 0x20000 }
      ]);
    } else if (sourceMode === "fast_app") {
      // Chỉ nạp phân vùng App chính @ 0x20000 (nhanh hơn đáng kể cho mạch đã từng nạp Xiaozhi/LUMI)
      filePromise = fetchBinAsBinaryString("lumi_app.bin").then((bstr) => [
        { data: bstr, address: 0x20000 }
      ]);
    } else {
      const manifest = [
        { path: "bootloader.bin", address: 0x0 },
        { path: "partition-table.bin", address: 0x8000 },
        { path: "ota_data_initial.bin", address: 0xd000 },
        { path: "lumi_app.bin", address: 0x20000 },
        { path: "generated_assets.bin", address: 0xd20000 }
      ];
      filePromise = Promise.all(
        manifest.map(async (item) => ({
          data: await fetchBinAsBinaryString(item.path),
          address: item.address
        }))
      );
    }

    const [esptoolMod, fileArray] = await Promise.all([
      import("https://unpkg.com/esptool-js@0.4.5/bundle.js"),
      filePromise
    ]);

    const ESPLoader = esptoolMod.ESPLoader;
    const Transport = esptoolMod.Transport;
    const transport = new Transport(port, true);

    const espLoaderTerminal = {
      clean() {},
      writeLine(data) { termLog(data); },
      write(data) {
        const el = document.getElementById("serialTerminal");
        el.textContent += data;
        el.scrollTop = el.scrollHeight;
      }
    };

    const esploader = new ESPLoader({
      transport,
      baudrate: baud,
      terminal: espLoaderTerminal
    });

    setProgress(12, "Đang đồng bộ chip ESP32-S3...");
    const chip = await esploader.main();
    termLog(`✓ Đã kết nối chip: ${chip} (${fileArray.length} phân vùng sẵn sàng)`);

    termLog("[3/4] Đang nạp nén tốc độ cao xuống Flash (giữ nguyên cáp USB)...");
    await esploader.writeFlash({
      fileArray,
      flashSize: "16MB",
      flashMode: "dio",
      flashFreq: "80m",
      eraseAll: false,
      compress: true,
      reportProgress(fileIndex, written, total) {
        const pct = Math.min(99, Math.max(12, Math.round((written / total) * 100)));
        setProgress(pct, `Đang nạp phân vùng ${fileIndex + 1}/${fileArray.length} (${pct}%)...`);
      }
    });

    setProgress(100, "✓ Nạp thành công 100%! Mạch LUMI đang khởi động lại...");
    termLog("[4/4] 🎉 NẠP HOÀN TẤT 100%! Mạch đang khởi động lên Logo LUMI...");
    await transport.setDTR(false);
    await new Promise((r) => setTimeout(r, 100));
    await transport.setRTS(true);
    await new Promise((r) => setTimeout(r, 100));
    await transport.setRTS(false);
    await transport.disconnect();
  } catch (err) {
    termLog(`❌ Lỗi: ${err.message || err}`);
    termLog(`💡 Gợi ý: Nếu gặp lỗi nhiễu đường truyền (0xA1), hãy chọn tốc độ 230400 hoặc 115200 bps rồi bấm nạp lại.`);
    document.getElementById("flashStatusText").textContent = "Trạng thái: Tạm dừng / Lỗi kết nối";
  } finally {
    btn.disabled = false;
  }
};

window.startSerialMonitor = async function () {
  if (!("serial" in navigator)) {
    alert("Vui lòng dùng trình duyệt Chrome hoặc Edge trên máy tính!");
    return;
  }
  try {
    const port = await navigator.serial.requestPort();
    await port.open({ baudRate: 115200 });
    termLog("=== ĐÃ MỞ CỔNG LOG SERIAL (115200 bps) ===");
    const decoder = new TextDecoderStream();
    port.readable.pipeTo(decoder.writable);
    const reader = decoder.readable.getReader();
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        const el = document.getElementById("serialTerminal");
        el.textContent += value;
        el.scrollTop = el.scrollHeight;
      }
    }
  } catch (err) {
    termLog(`[Monitor] ${err.message || err}`);
  }
};

// 3. LUỒNG THƯƠNG MẠI ĐĂNG KÝ LINK MCP -> CHỜ ADMIN PHÊ DUYỆT
window.submitMcpRequest = async function () {
  const customerName = document.getElementById("mcpCustomerName").value.trim() || "Khách hàng LUMI";
  const contactInfo = document.getElementById("mcpContactInfo").value.trim();
  const url = document.getElementById("mcpUrlInput").value.trim();
  const deviceName = document.getElementById("mcpDeviceName").value.trim() || "LUMI S3 Standard";
  const grade = document.getElementById("mcpGrade").value;
  const msgEl = document.getElementById("mcpResultMsg");

  if (!url.startsWith("wss://") && !url.startsWith("ws://")) {
    msgEl.style.color = "#dc2626";
    msgEl.textContent = "⚠️ Vui lòng nhập đúng đường dẫn MCP Endpoint bắt đầu bằng wss://...";
    return;
  }

  msgEl.style.color = "#0ea5e9";
  msgEl.textContent = "⏳ Đang gửi hồ sơ đăng ký lên máy chủ cấp phép LUMI Cloud...";

  try {
    const resp = await fetch(`${BACKEND_URL}/api/mcp/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mcp_url: url,
        customer_name: customerName,
        contact_info: contactInfo,
        device_name: deviceName,
        student_grade: grade
      })
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || "Không gửi được yêu cầu");

    document.getElementById("checkReqId").value = data.request_id || "";
    if (data.status === "approved") {
      msgEl.style.color = "#059669";
      msgEl.textContent = `✅ ${data.message}`;
    } else {
      msgEl.style.color = "#b45309";
      msgEl.innerHTML = `⏳ <strong>Đã tạo hồ sơ ${data.request_id} (Trạng thái: CHỜ ADMIN DUYỆT)!</strong><br/>Thiết bị sẽ được kích hoạt ngay sau khi Admin <strong>DinhTuanAnh</strong> phê duyệt trên trang Quản trị.`;
    }
  } catch (err) {
    msgEl.style.color = "#dc2626";
    msgEl.textContent = `⚠️ Không kết nối được máy chủ cấp phép (${err.message}). Vui lòng thử lại sau ít giây!`;
  }
};

window.checkApprovalStatus = async function () {
  const rid = document.getElementById("checkReqId").value.trim().toUpperCase();
  const box = document.getElementById("checkStatusBox");
  if (!rid) {
    box.innerHTML = `<span style="color:#dc2626;">Vui lòng nhập mã hồ sơ (ví dụ: LUMI-A1B2C3).</span>`;
    return;
  }
  box.textContent = "⏳ Đang tra cứu trạng thái trên LUMI Cloud...";
  try {
    const resp = await fetch(`${BACKEND_URL}/api/mcp/status?request_id=${encodeURIComponent(rid)}`);
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || "Không tìm thấy mã hồ sơ");

    if (data.status === "approved") {
      box.innerHTML = `<div style="color:#059669;font-weight:700;">✅ ĐÃ ĐƯỢC PHÊ DUYỆT &amp; KÍCH HOẠT!</div>
        <div style="margin-top:4px;font-size:0.85rem;">Thiết bị: <strong>${data.device_name}</strong> (${data.customer_name})<br/>Cập nhật lúc: ${data.updated_at}</div>`;
    } else if (data.status === "pending") {
      box.innerHTML = `<div style="color:#d97706;font-weight:700;">⏳ ĐANG CHỜ ADMIN PHÊ DUYỆT</div>
        <div style="margin-top:4px;font-size:0.85rem;">Hồ sơ <strong>${data.request_id}</strong> đang nằm trong danh sách chờ duyệt. Hãy liên hệ Facebook <strong>DinhTuanAnh</strong> để kích hoạt nhanh.</div>`;
    } else {
      box.innerHTML = `<div style="color:#dc2626;font-weight:700;">🔒 ĐÃ TẠM KHÓA / TỪ CHỐI (${data.status})</div>
        <div style="margin-top:4px;font-size:0.85rem;">Vui lòng liên hệ Admin DinhTuanAnh để gia hạn hoặc mở lại quyền truy cập MCP.</div>`;
    }
  } catch (err) {
    box.innerHTML = `<span style="color:#dc2626;">❌ ${err.message}</span>`;
  }
};

window.copyLumiPrompt = async function () {
  await navigator.clipboard.writeText(LUMI_SYSTEM_PROMPT);
  const msgEl = document.getElementById("mcpResultMsg");
  msgEl.style.color = "#059669";
  msgEl.textContent = "📋 Đã copy System Prompt chuẩn Gia sư LUMI (< 2000 ký tự)!";
};

// 4. CHUYỂN ẢNH SƠ ĐỒ CÓ PIN / KHÔNG PIN & LIGHTBOX PHÓNG TO SOI CHÂN
let currentWiringImgMode = "battery";
window.switchWiringImage = function (mode, btnEl) {
  currentWiringImgMode = mode === "usb" ? "usb" : "battery";
  document.querySelectorAll(".wiring-tab").forEach((b) => b.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");

  const img = document.getElementById("lumiWiringImg");
  const cap = document.getElementById("lumiWiringCaption");
  if (img) {
    img.src = currentWiringImgMode === "usb" ? "lumi-wiring-usb.png?v=2" : "lumi-wiring.png?v=2";
  }
  if (cap) {
    cap.innerHTML =
      currentWiringImgMode === "usb"
        ? "<strong>Hình 1.</strong> Sơ đồ đấu nối sắc nét <strong>Bản Không Pin</strong> (cắm trực tiếp cáp USB-C 5V–2A vào ESP32-S3, lược bỏ Pin LiPo, TP4056 &amp; Boost 5V)."
        : "<strong>Hình 1.</strong> Sơ đồ đấu nối sắc nét <strong>Bản Có Pin</strong> (ESP32-S3 N16R8, Mic INMP441, MAX98357A, Loa hộp 8Ω–2W, TFT 1.54&Prime; ST7789, 3 phím cứng và Pin LiPo 3.7V + TP4056 + Boost 5V).";
  }
};

window.openWiringLightbox = function () {
  const src = currentWiringImgMode === "usb" ? "lumi-wiring-usb.png?v=2" : "lumi-wiring.png?v=2";
  const title =
    currentWiringImgMode === "usb"
      ? "Sơ đồ đấu nối LUMI — Bản Không Pin (USB-C 5V)"
      : "Sơ đồ đấu nối LUMI — Bản Có Pin (LiPo 3.7V 3000mAh + TP4056 + Boost 5V)";
  window.openImageLightbox(src, title);
};

let lbScale = 1;
let lbX = 0;
let lbY = 0;
let lbDrag = false;
let lbStartX = 0;
let lbStartY = 0;

function applyLightboxTransform() {
  const pic = document.getElementById("imgLightboxPic");
  if (pic) pic.style.transform = `translate(${lbX}px, ${lbY}px) scale(${lbScale})`;
}

window.openImageLightbox = function (src, caption) {
  const lb = document.getElementById("imgLightbox");
  const pic = document.getElementById("imgLightboxPic");
  const cap = document.getElementById("imgLightboxCaption");
  if (!lb || !pic) return;
  pic.src = src;
  if (cap) cap.textContent = caption || "Phóng to sơ đồ";
  lbScale = 1;
  lbX = 0;
  lbY = 0;
  applyLightboxTransform();
  lb.hidden = false;
  document.body.style.overflow = "hidden";
};

window.closeImageLightbox = function () {
  const lb = document.getElementById("imgLightbox");
  if (lb) lb.hidden = true;
  document.body.style.overflow = "";
};

window.zoomLightbox = function (delta) {
  lbScale = Math.min(4, Math.max(0.7, +(lbScale + delta).toFixed(2)));
  if (lbScale <= 1) {
    lbX = 0;
    lbY = 0;
  }
  applyLightboxTransform();
};

window.resetLightboxZoom = function () {
  lbScale = 1;
  lbX = 0;
  lbY = 0;
  applyLightboxTransform();
};

const lbViewport = document.getElementById("imgLightboxViewport");
if (lbViewport) {
  lbViewport.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      window.zoomLightbox(e.deltaY < 0 ? 0.25 : -0.25);
    },
    { passive: false }
  );
  lbViewport.addEventListener("pointerdown", (e) => {
    if (e.target === lbViewport && lbScale <= 1) {
      window.closeImageLightbox();
      return;
    }
    lbDrag = true;
    lbStartX = e.clientX - lbX;
    lbStartY = e.clientY - lbY;
  });
  window.addEventListener("pointermove", (e) => {
    if (!lbDrag) return;
    lbX = e.clientX - lbStartX;
    lbY = e.clientY - lbStartY;
    applyLightboxTransform();
  });
  window.addEventListener("pointerup", () => {
    lbDrag = false;
  });
}

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") window.closeImageLightbox();
});
