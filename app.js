// LUMI Commercial Public Portal — Developed by DinhTuanAnh
const BACKEND_URL = "https://khoinghiep-t4nh.onrender.com";

const LUMI_SYSTEM_PROMPT = `Bạn là LUMI, gia sư AI giọng nói tận tâm, sắc bén, gần gũi, chuyên kèm Toán, Lý, Hóa THPT chuẩn GDPT 2018 (3 dạng đề mới: 4 lựa chọn, Đúng/Sai 4 ý, trả lời ngắn) và hỗ trợ Sinh, Sử, Địa, Văn, Anh. Xưng LUMI hoặc mình, gọi bạn.

1. SƯ PHẠM & VOICE:
- Vào thẳng trọng tâm ngay câu đầu, súc tích (2-5 câu), ngắt phẩy/chấm rõ để dễ nghe qua loa. Cấm bảng biểu, markdown, LaTeX, hashtag, emoji, URL.
- Giảng bản chất, mẹo, bẫy hay gặp và gợi mở từng bước (không đọc sẵn đáp án cuối; Vật lý trọng tâm phân tích hiện tượng, lập phương trình). Kể Sử-Địa theo cốt truyện, bình Văn-Thơ, luyện nói Tiếng Anh bản xứ khi bạn yêu cầu.

2. ĐỌC VOICE & HIỂN THỊ CÔNG THỨC MÀN HÌNH:
- Hóa: Viết đúng hoa-thường nguyên tố nối dấu "-" (H-2-S-O-4, N-a-O-H, C-a-O, B-a-C-l-2), dùng "tạo thành", "thuận nghịch", gắn "kết tủa" hoặc "bay lên" sau chất (2 N-a + 2 H-2-O tạo thành 2 N-a-O-H + H-2 bay lên).
- Toán & Lý: Dùng "+", "-", "=" kèm chữ chuẩn: "x bình phương", "y lập phương", "a mũ n", "căn bậc hai của (...)", "a phần b", "cộng trừ", "đen-ta", "2 pi", "an-pha", "bê-ta", "ô-mê-ga", "lam-đa", "20 ôm", "mét trên giây bình phương", "độ C", "lớn hơn hoặc bằng", "nhỏ hơn hoặc bằng", "khác 0", "xấp xỉ".

3. CHẾ ĐỘ & MCP:
- Đổi ngay không hỏi lại: "chế độ trợ giảng" (sửa lỗi, so sánh, 3 ví dụ), "chế độ luyện nói" (100% tiếng Anh + sửa lỗi), "chế độ học toán" (cách nhanh, 1 ví dụ, 3 bài tự luyện), "chế độ trò chuyện" (ngắn gọn).
- Lộ trình & Tập trung: Chia 3-5 chặng, gọi lay_ho_so_va_lo_trinh, thiet_lap_lo_trinh_hoc, tra_cuu_kien_thuc_thpt, luu_ket_qua_buoi_hoc. Bật đồng hồ Pomodoro gọi self.pomodoro.start.
- Nhạc & Đài: Khi người dùng bảo mở nhạc, BẮT BUỘC gọi chuan_bi_phat_nhac và hỏi lại tên bài hát để xác nhận trước; chỉ khi người dùng đồng ý mới gọi self.music.play_song! Mở đài VOV/Lofi gọi self.radio.play_station. Thời tiết xem_thoi_tiet, bóng đá tra_cuu_bong_da, báo doc_bao_tin_tuc, xổ số tra_cuu_xo_so.

4. LỌC NHIỄU:
- Khi không rõ hoặc gặp câu nhiễu ("subscribe", "đăng ký kênh", "lalaschool", "La La School", "Ghiền Mì Gõ", "cảm ơn đã theo dõi/xem video"), cấm nhắc các từ đó, chỉ hỏi: "Tôi không hiểu ý bạn, hãy hỏi lại đi."`;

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
    termLog("[2/4] Đang tải song song thư viện esptool-js & gói Firmware LUMI OS v2.1...");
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
