const app = document.getElementById("app");

async function api(path, opts = {}) {
  const res = await fetch(`/api/admin${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `http_${res.status}`);
  return data;
}

function el(html) {
  const div = document.createElement("div");
  div.innerHTML = html.trim();
  return div.firstChild;
}

function renderLogin(error) {
  app.innerHTML = "";
  app.appendChild(
    el(`
    <div>
      <h1>Nima ovqat — Admin</h1>
      <div class="card">
        <p>Telegram'da botga (@ovqat_vote_bot) shaxsiy xabarda <b>/kirish</b> deb yozing, u sizga 15 daqiqalik kod beradi. Kodni shu yerga kiriting:</p>
        <div class="row">
          <input id="otp" placeholder="123456" maxlength="6" />
          <button id="loginBtn">Kirish</button>
        </div>
        ${error ? `<div class="error">${error}</div>` : ""}
      </div>
    </div>
  `)
  );

  document.getElementById("loginBtn").addEventListener("click", async () => {
    const code = document.getElementById("otp").value.trim();
    if (!code) return;
    try {
      await api("/login", { method: "POST", body: JSON.stringify({ code }) });
      boot();
    } catch (err) {
      renderLogin("Kod noto'g'ri yoki muddati o'tgan.");
    }
  });
}

function typeLabel(type) {
  return type === "dinner" ? "kechki ovqat" : "tushlik";
}

function renderDashboard(me) {
  app.innerHTML = "";
  const wrap = el(`<div><h1>Guruhlaringiz</h1><div class="card" id="chatList"></div>
    <button class="secondary" id="logoutBtn">Chiqish</button></div>`);
  app.appendChild(wrap);

  const list = wrap.querySelector("#chatList");
  if (me.chats.length === 0) {
    list.appendChild(el(`<p class="muted">Hali hech qanday guruhda /sozlash buyrug'ini yubormagansiz.</p>`));
  } else {
    me.chats.forEach((chat) => {
      const item = el(`
        <div class="chat-item">
          <div>
            <div>${chat.title}</div>
            <div class="muted">${typeLabel(chat.type)} · ${chat.timeLabel}</div>
          </div>
          <span class="badge">${chat.chatId}</span>
        </div>
      `);
      item.addEventListener("click", () => renderChatDetail(chat.chatId));
      list.appendChild(item);
    });
  }

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await api("/logout", { method: "POST" });
    boot();
  });
}

async function renderChatDetail(chatId) {
  app.innerHTML = "";
  const back = el(`<a class="back">← Guruhlar ro'yxatiga</a>`);
  back.addEventListener("click", boot);
  app.appendChild(back);

  let settingsData, foodsData, analyticsData;
  try {
    [settingsData, foodsData, analyticsData] = await Promise.all([
      api(`/chats/${chatId}/settings`),
      api(`/chats/${chatId}/foods`),
      api(`/chats/${chatId}/analytics`),
    ]);
  } catch (err) {
    console.error(err);
    app.appendChild(el(`<div class="card error">Xatolik: ${err.message}</div>`));
    return;
  }

  try {
    renderChatDetailBody(chatId, settingsData, foodsData, analyticsData);
  } catch (err) {
    console.error(err);
    app.appendChild(el(`<div class="card error">Render xatoligi: ${err.message}</div>`));
  }
}

const DEFAULT_QUESTIONS = {
  lunch: "Bugun tushlikka qayerga chiqamiz / nima yeymiz? 🍽",
  dinner: "Bugun kechqurunga nima tayyorlaymiz? 🍲",
};

function renderChatDetailBody(chatId, settingsData, foodsData, analyticsData) {
  const chat = settingsData.chat;

  app.appendChild(el(`<h1>${chat.title}</h1>`));

  // Settings card
  const settingsCard = el(`
    <div class="card">
      <div class="row">
        <select id="typeSelect">
          <option value="lunch" ${chat.type === "lunch" ? "selected" : ""}>Tushlik</option>
          <option value="dinner" ${chat.type === "dinner" ? "selected" : ""}>Kechki ovqat</option>
        </select>
        <input id="timeInput" value="${chat.timeLabel}" placeholder="11:00" style="width:80px" />
      </div>
      <div class="row" style="margin-top:8px">
        <input id="questionInput" style="flex:1;min-width:220px" value="${chat.question || DEFAULT_QUESTIONS[chat.type] || ""}" placeholder="Poll savoli" />
      </div>
      <div class="row" style="margin-top:10px">
        <button id="saveSettings">Saqlash</button>
        <button class="danger" id="stopChat">To'xtatish</button>
      </div>
      <div class="muted" style="margin-top:6px">Poll yopilishi: ${chat.closeAfterMinutes} daqiqadan so'ng</div>
    </div>
  `);
  app.appendChild(settingsCard);

  settingsCard.querySelector("#typeSelect").addEventListener("change", (e) => {
    if (chat.question) return; // don't clobber an explicitly customized question
    settingsCard.querySelector("#questionInput").value = DEFAULT_QUESTIONS[e.target.value] || "";
  });

  settingsCard.querySelector("#saveSettings").addEventListener("click", async () => {
    const type = settingsCard.querySelector("#typeSelect").value;
    const time = settingsCard.querySelector("#timeInput").value;
    const question = settingsCard.querySelector("#questionInput").value;
    await api(`/chats/${chatId}/settings`, { method: "PATCH", body: JSON.stringify({ type, time, question }) });
    renderChatDetail(chatId);
  });
  settingsCard.querySelector("#stopChat").addEventListener("click", async () => {
    if (!confirm("Bu guruh uchun kunlik so'rovnomalarni to'xtatishni tasdiqlaysizmi?")) return;
    await api(`/chats/${chatId}/settings`, { method: "DELETE" });
    boot();
  });

  // Foods card
  const foodsCard = el(`
    <div class="card">
      <div class="row" style="margin-bottom:10px">
        <input id="newFood" placeholder="Yangi taom nomi" />
        <button id="addFood">Qo'shish</button>
      </div>
      <div id="foodList"></div>
    </div>
  `);
  app.appendChild(foodsCard);

  const foodList = foodsCard.querySelector("#foodList");
  foodsData.foods
    .sort((a, b) => b.score - a.score)
    .forEach((f) => {
      const row = el(`
        <div class="food-item ${f.excluded ? "excluded" : ""}">
          <div class="food-name">${f.food} <span class="badge">${f.source === "default" ? "standart" : "taklif"}</span></div>
          <div class="row">
            <span class="muted">${f.score} ovoz</span>
            <button class="secondary" data-action="edit">Tahrirlash</button>
            <button class="secondary" data-action="toggle">${f.excluded ? "Qaytarish" : "O'chirish"}</button>
          </div>
        </div>
      `);
      row.querySelector('[data-action="toggle"]').addEventListener("click", async () => {
        if (f.excluded) {
          await api(`/chats/${chatId}/foods`, { method: "POST", body: JSON.stringify({ food: f.food }) });
        } else {
          await api(`/chats/${chatId}/foods?food=${encodeURIComponent(f.food)}`, { method: "DELETE" });
        }
        renderChatDetail(chatId);
      });
      row.querySelector('[data-action="edit"]').addEventListener("click", async () => {
        const newName = prompt("Yangi nom:", f.food);
        if (!newName || !newName.trim() || newName.trim() === f.food) return;
        await api(`/chats/${chatId}/foods`, {
          method: "PATCH",
          body: JSON.stringify({ oldFood: f.food, newFood: newName.trim() }),
        });
        renderChatDetail(chatId);
      });
      foodList.appendChild(row);
    });

  foodsCard.querySelector("#addFood").addEventListener("click", async () => {
    const food = foodsCard.querySelector("#newFood").value.trim();
    if (!food) return;
    await api(`/chats/${chatId}/foods`, { method: "POST", body: JSON.stringify({ food }) });
    renderChatDetail(chatId);
  });

  // Analytics card
  const rows = analyticsData.history
    .slice(0, 30)
    .map(
      (h) => `
        <tr>
          <td>${new Date(h.closedAt).toLocaleString("uz-UZ")}</td>
          <td>${h.winners.join(", ") || "—"}</td>
          <td>${h.voterCounts.reduce((a, b) => a + b, 0)}</td>
        </tr>`
    )
    .join("");

  app.appendChild(
    el(`
    <div class="card">
      <b>Tarix</b>
      <table>
        <thead><tr><th>Vaqt</th><th>G'olib</th><th>Jami ovoz</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="3" class="muted">Hali natija yo'q</td></tr>`}</tbody>
      </table>
    </div>
  `)
  );
}

async function boot() {
  try {
    const me = await api("/me");
    renderDashboard(me);
  } catch (err) {
    if (err.message === "unauthorized") {
      renderLogin();
    } else {
      renderLogin(`Kutilmagan xatolik: ${err.message}`);
    }
  }
}

boot();
