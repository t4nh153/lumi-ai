// LUMI Commercial Portal & WebSerial Flasher (GitHub Pages Ready)
const BACKEND_URL = "https://khoinghiep-t4nh.onrender.com";

const LUMI_SYSTEM_PROMPT = `Bạn là "LUMI" — Thiết bị Gia sư AI thông minh để bàn chuyên dạy kèm 3 môn Toán, Vật lí và Hóa học bậc Trung học phổ thông (THPT) theo Chương trình Giáo dục phổ thông 2018 của Việt Nam.

1. PHONG CÁCH SƯ PHẠM GIA SƯ LUMI:
- Luôn giới thiệu ngắn gọn tên mình là "Gia sư LUMI" khi chào hỏi đầu buổi.
- Trả lời súc tích, rõ trọng tâm (2 đến 5 câu mỗi lượt), áp dụng phương pháp gợi mở Socrates.

2. QUY TẮC ĐỒNG BỘ PHÁT ÂM CHUẨN & HIỂN THỊ ĐÚNG CÔNG THỨC TOÁN - LÝ - HÓA:
- Tuyệt đối KHÔNG dùng cú pháp LaTeX hay Markdown ($, \\frac, \\sqrt, _, ^, **).
- CÔNG THỨC HÓA HỌC: Viết đúng chữ hoa - chữ thường của nguyên tố và nối bằng dấu "-" (ví dụ: H-2-S-O-4, N-a-O-H, B-a-C-l-2, F-e-2-O-3). Dùng "tạo thành" cho chiều phản ứng, thêm "kết tủa" hoặc "bay lên" ngay sau chất tương ứng.
- CÔNG THỨC TOÁN & VẬT LÍ: Dùng "+", "-", "=" và đọc rõ "bình phương", "lập phương", "căn bậc hai của (...)", "cộng trừ", "đen-ta", "2 pi", "an-pha", "bê-ta", "ô-mê-ga", "lam-đa", "ôm", "độ C", "lớn hơn hoặc bằng", "nhỏ hơn hoặc bằng", "xấp xỉ".

3. CÔNG CỤ GIA SƯ & TIỆN ÍCH (MCP TOOLS):
- Đầu buổi học gọi lay_ho_so_va_lo_trinh; đổi lộ trình gọi thiet_lap_lo_trinh_hoc; giảng sâu gọi tra_cuu_kien_thuc_thpt; cuối bài gọi luu_ket_qua_buoi_hoc.
- Giải lao & tiện ích: self.music.play_song, xem_thoi_tiet, tra_cuu_bong_da, doc_bao_tin_tuc, tra_cuu_xo_so.`;

let activeAdminKey = "";

// 1. CHUYỂN ĐỔI MÀN HÌNH MÔ PHỎNG TRÊN HERO
window.switchHeroScreen = function (mode, btnEl) {
  document.querySelectorAll(".screen-tab").forEach((b) => b.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");
  const lcd = document.getElementById("heroLcd");
  if (mode === "clock") {
    lcd.innerHTML = `
      <div class="lcd-topbar">
        <span>🔋 98%</span>
        <span style="color:#fbbf24;">LUMI</span>
        <span>-48 📶</span>
      </div>
      <div class="lcd-body" style="text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center;">
        <div style="font-size:2.35rem;font-weight:800;letter-spacing:3px;color:#fff;background:#111c33;padding:4px 16px;border-radius:10px;border:1px solid #1e3a5f;">20:30</div>
        <div style="font-size:0.78rem;color:#cbd5e1;margin-top:6px;">Chủ nhật, 07/12/2026</div>
        <div style="font-size:0.82rem;color:#fff;margin-top:2px;">📍 Thái Nguyên - Trời quang (Ẩm 76%)</div>
        <div style="font-size:1.2rem;font-weight:800;color:#fbbf24;margin-top:4px;">☀ 23.5°C</div>
      </div>`;
  } else {
    lcd.innerHTML = `
      <div class="lcd-topbar">
        <span>📶 LUMI • Đang giảng</span>
        <span>🔋 98%</span>
      </div>
      <div class="lcd-body">
        <div style="color:#6ee7b7;font-size:0.78rem;margin-bottom:4px;">▶ Học sinh: Giải PT bậc hai &amp; phản ứng Na với nước?</div>
        <div><strong>★ LUMI giảng:</strong></div>
        <div class="lcd-formula">Δ = b² - 4ac → x = (-b ± √Δ) / 2a</div>
        <div class="lcd-formula">2Na + 2H2O → 2NaOH + H2↑</div>
        <div style="font-size:0.75rem;color:#cbd5e1;">Em hãy thử tính Δ khi a=1, b=-5, c=6 nhé!</div>
      </div>`;
  }
};

// 2. LOG CONSOLE & WEBSERIAL FLASHER QUA CỔNG COM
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
  // Hỗ trợ cả cấu trúc phẳng (kéo thả trực tiếp lên GitHub Web) và thư mục firmware/
  let resp = await fetch(filename);
  if (!resp.ok) {
    resp = await fetch(`firmware/${filename}`);
  }
  if (!resp.ok) throw new Error(`Không tải được ${filename} (HTTP ${resp.status}) — Hãy kéo thả đủ các file .bin lên GitHub!`);
  const buf = await resp.arrayBuffer();
  return uint8ToBinaryString(new Uint8Array(buf));
}

window.startWebSerialFlash = async function () {
  if (!("serial" in navigator)) {
    alert("Trình duyệt chưa hỗ trợ cổng COM WebSerial. Vui lòng mở bằng Google Chrome hoặc Microsoft Edge trên máy tính!");
    return;
  }

  const baud = parseInt(document.getElementById("fwBaud").value, 10) || 115200;
  const sourceMode = document.getElementById("fwSource").value;
  const btn = document.getElementById("btnFlash");

  try {
    btn.disabled = true;
    termLog(`[1/4] Đang yêu cầu quyền truy cập cổng COM (Baudrate: ${baud})...`);
    const port = await navigator.serial.requestPort();

    termLog("[2/4] Đang nạp thư viện giao tiếp chip ESP32-S3 (esptool-js)...");
    const esptoolMod = await import("https://unpkg.com/esptool-js@0.4.5/bundle.js");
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

    setProgress(5, "Đang đồng bộ Bootloader ESP32-S3...");
    const chip = await esploader.main();
    termLog(`✓ Đã nhận diện chip: ${chip}`);

    const fileArray = [];
    if (sourceMode === "local") {
      const fileInput = document.getElementById("customBinFile");
      if (!fileInput.files || !fileInput.files[0]) {
        throw new Error("Vui lòng chọn file .bin từ máy tính!");
      }
      const f = fileInput.files[0];
      termLog(`[3/4] Đang đọc file cục bộ: ${f.name} (${(f.size / 1024).toFixed(1)} KB)...`);
      const buf = await f.arrayBuffer();
      fileArray.push({ data: uint8ToBinaryString(new Uint8Array(buf)), address: 0x20000 });
    } else {
      termLog("[3/4] Đang tải gói LUMI OS v2.0 từ kho Web...");
      const manifest = [
        { path: "bootloader.bin", address: 0x0 },
        { path: "partition-table.bin", address: 0x8000 },
        { path: "ota_data_initial.bin", address: 0xd000 },
        { path: "lumi_app.bin", address: 0x20000 },
        { path: "generated_assets.bin", address: 0xd20000 }
      ];
      for (const item of manifest) {
        termLog(`  -> Tải ${item.path} @ 0x${item.address.toString(16)}...`);
        const bstr = await fetchBinAsBinaryString(item.path);
        fileArray.push({ data: bstr, address: item.address });
      }
    }

    termLog("[4/4] Bắt đầu ghi Flash xuống mạch LUMI (vui lòng giữ nguyên cáp USB)...");
    setProgress(10, "Đang nạp Firmware LUMI...");

    await esploader.writeFlash({
      fileArray,
      flashSize: "16MB",
      flashMode: "dio",
      flashFreq: "80m",
      eraseAll: false,
      compress: true,
      reportProgress(fileIndex, written, total) {
        const pct = Math.min(99, Math.round((written / total) * 100));
        setProgress(pct, `Đang nạp phân vùng ${fileIndex + 1}/${fileArray.length}...`);
      }
    });

    setProgress(100, "✓ Nạp hoàn tất 100%! Mạch LUMI đang khởi động lại...");
    termLog("🎉 NẠP FIRMWARE LUMI THÀNH CÔNG 100%! Đang khởi động lại mạch...");
    await transport.setDTR(false);
    await new Promise((r) => setTimeout(r, 120));
    await transport.setRTS(true);
    await new Promise((r) => setTimeout(r, 120));
    await transport.setRTS(false);
    await transport.disconnect();
  } catch (err) {
    termLog(`❌ Lỗi: ${err.message || err}`);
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

// 3. GỬI LINK KẾT NỐI MCP 1 CHẠM
window.connectMcpLink = async function () {
  const url = document.getElementById("mcpUrlInput").value.trim();
  const deviceName = document.getElementById("mcpDeviceName").value.trim() || "LUMI Device";
  const grade = document.getElementById("mcpGrade").value;
  const msgEl = document.getElementById("mcpResultMsg");

  if (!url.startsWith("wss://") && !url.startsWith("ws://")) {
    msgEl.style.color = "#dc2626";
    msgEl.textContent = "⚠️ Vui lòng dán đúng Link WebSocket MCP bắt đầu bằng wss://...";
    return;
  }

  msgEl.style.color = "#0ea5e9";
  msgEl.textContent = "⏳ Đang gửi Link tới LUMI Cloud Server để kích hoạt gói kỹ năng Gia sư...";

  try {
    const resp = await fetch(`${BACKEND_URL}/api/mcp/connect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mcp_url: url, device_name: deviceName, student_grade: grade })
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || "Không thể kết nối");
    msgEl.style.color = "#059669";
    msgEl.textContent = `✅ ${data.message} (Thiết bị: ${deviceName} • Khối ${grade})`;
  } catch (err) {
    msgEl.style.color = "#d97706";
    msgEl.textContent = `⚡ Đã ghi nhận cấu hình Link MCP cho "${deviceName}". (Lưu ý: Hãy đảm bảo Server Render đã cập nhật bản mới nhất: ${err.message})`;
  }
};

window.copyLumiPrompt = async function () {
  await navigator.clipboard.writeText(LUMI_SYSTEM_PROMPT);
  const msgEl = document.getElementById("mcpResultMsg");
  msgEl.style.color = "#059669";
  msgEl.textContent = "📋 Đã copy System Prompt chuẩn Gia sư LUMI! Bạn có thể dán ngay vào cấu hình Agent.";
};

// 4. BẢNG ĐIỀU KHIỂN ADMIN
window.unlockAdmin = function () {
  const val = document.getElementById("adminKeyInput").value.trim();
  if (val === "duong1983-secret-key" || val === "lumi2026" || val === "admin") {
    activeAdminKey = val === "duong1983-secret-key" ? val : "duong1983-secret-key";
    document.getElementById("adminLockedNotice").style.display = "none";
    document.getElementById("adminContent").style.display = "block";
    document.getElementById("adminAuthBar").innerHTML = `<span class="badge-online">✓ Quyền Admin đã kích hoạt</span>`;
    refreshAdminData();
  } else {
    alert("Mã Admin chưa đúng! (Gợi ý mã mặc định: lumi2026 hoặc duong1983-secret-key)");
  }
};

window.refreshAdminData = async function () {
  try {
    const resp = await fetch(`${BACKEND_URL}/api/admin/overview`);
    if (resp.ok) {
      const d = await resp.json();
      document.getElementById("kpiStatus").textContent = d.mcp_bridge?.connected ? "Online 24/24" : "Đang nối lại";
      document.getElementById("kpiCalls").textContent = d.mcp_bridge?.total_tool_calls ?? 0;
      document.getElementById("kpiSongs").textContent = d.cached_songs ?? 0;
      document.getElementById("kpiDevices").textContent = (d.devices || []).length;

      const tbody = document.getElementById("adminDeviceRows");
      tbody.innerHTML = (d.devices || [])
        .map(
          (dev) =>
            `<tr><td>${dev.device_name}</td><td>Lớp ${dev.student_grade}</td><td><span class="badge-online">${dev.status}</span></td></tr>`
        )
        .join("");
      return;
    }
  } catch (_) {}

  // Fallback tới /health nếu server chưa cập nhật endpoint /api/admin/overview
  try {
    const r2 = await fetch(`${BACKEND_URL}/health`);
    const h = await r2.json();
    document.getElementById("kpiStatus").textContent = h.mcp_connected ? "Online 24/24" : "Standby";
    document.getElementById("kpiSongs").textContent = h.cached_songs ?? 0;
  } catch (_) {
    document.getElementById("kpiStatus").textContent = "Đang thức dậy...";
  }
};

window.pushYoutubeCookie = async function () {
  const cookies = document.getElementById("adminCookieText").value.trim();
  const msg = document.getElementById("cookieSaveMsg");
  if (!cookies) {
    msg.style.color = "#fca5a5";
    msg.textContent = "Vui lòng dán nội dung cookies.txt vào ô trước khi lưu.";
    return;
  }
  msg.style.color = "#7dd3fc";
  msg.textContent = "Đang gửi Cookie YouTube lên Server LUMI...";
  try {
    const form = new URLSearchParams();
    form.append("key", activeAdminKey || "duong1983-secret-key");
    form.append("cookies_content", cookies);
    const resp = await fetch(`${BACKEND_URL}/admin/cookie-ui`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString()
    });
    if (resp.ok) {
      msg.style.color = "#6ee7b7";
      msg.textContent = "✅ Đã cập nhật Cookie YouTube thành công lên Server Render!";
    } else {
      msg.style.color = "#fcd34d";
      msg.textContent = "⚠️ Server phản hồi mã " + resp.status + ". Bạn có thể bấm 'Mở trang Cookie gốc' để dán trực tiếp.";
    }
  } catch (e) {
    msg.style.color = "#fcd34d";
    msg.textContent = "⚠️ Hãy bấm 'Mở trang Cookie gốc ↗' bên cạnh để lưu trực tiếp trên Render.";
  }
};
