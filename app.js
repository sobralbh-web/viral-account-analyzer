import { accounts, videos, growth } from "./data.js";

const formatCompact = new Intl.NumberFormat("pt-BR", { notation:"compact", maximumFractionDigits:1 });
let storedAccounts = loadAccounts();
let schedules = [];
let calendarDate = new Date();
calendarDate.setDate(1);

function loadAccounts() {
  try { return JSON.parse(localStorage.getItem("accounts")) || [...accounts]; } catch { return [...accounts]; }
}

function renderMetrics() {
  const totalFollowers = storedAccounts.reduce((sum, account) => sum + account.followers, 0);
  const averageEngagement = storedAccounts.reduce((sum, account) => sum + account.engagement, 0) / storedAccounts.length;
  const values = [
    ["Contas monitoradas", storedAccounts.length, "+2 este mes"],
    ["Seguidores totais", formatCompact.format(totalFollowers), "+8.4%"],
    ["Engajamento medio", `${averageEngagement.toFixed(1)}%`, "+1.2 p.p."],
    ["Videos analisados", videos.length * 124, "+324 novos"]
  ];
  document.querySelector("#metrics").innerHTML = values.map(([label,value,change]) =>
    `<article class="metric"><p class="eyebrow">${label}</p><div class="metric-value">${value}</div><div class="metric-change">${change}</div></article>`
  ).join("");
}

function renderChart() {
  const max = Math.max(...growth);
  document.querySelector("#growth-chart").innerHTML = growth.map((value,index) => {
    const height = Math.max(12, value / max * 100);
    const day = ["Seg","Ter","Qua","Qui","Sex","Sab","Dom"][index];
    return `<div class="bar" style="height:${height}%"><span>${day}</span></div>`;
  }).join("");
}

function renderTopVideos() {
  const top = [...videos].sort((a,b) => b.score-a.score).slice(0,4);
  document.querySelector("#top-videos").innerHTML = top.map((video,index) =>
    `<div class="video-row"><div class="rank">${index+1}</div><div><div class="video-name">${video.title}</div><div class="video-meta">@${video.account} · ${formatCompact.format(video.views)} views</div></div><div class="score">${video.score}</div></div>`
  ).join("");
}

function renderAccounts() {
  document.querySelector("#accounts-table").innerHTML = storedAccounts.map(account =>
    `<tr><td class="account-name">@${account.name}</td><td><span class="platform">${account.platform}</span></td><td>${formatCompact.format(account.followers)}</td><td>${account.engagement}%</td><td><span class="status">Monitorando</span></td></tr>`
  ).join("");
}

function renderVideos() {
  const platform = document.querySelector("#platform-filter").value;
  const filtered = platform === "all" ? videos : videos.filter(video => video.platform === platform);
  document.querySelector("#videos-table").innerHTML = [...filtered].sort((a,b) => b.score-a.score).map(video =>
    `<tr><td class="account-name">${video.title}</td><td>@${video.account}</td><td>${formatCompact.format(video.views)}</td><td>${video.engagement}%</td><td><span class="score">${video.score}</span></td></tr>`
  ).join("");
}

document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
  button.classList.add("active");
  document.querySelectorAll(".view").forEach(view => view.classList.add("hidden"));
  document.querySelector(`#${button.dataset.view}-view`).classList.remove("hidden");
  document.querySelector("#page-title").textContent = button.textContent;
  document.querySelector("#add-account").textContent =
    button.dataset.view === "calendar" ? "Novo agendamento" : "Adicionar conta";
}));

const dialog = document.querySelector("#account-dialog");
document.querySelector("#add-account").addEventListener("click", () => {
  if (document.querySelector("#calendar-view").classList.contains("hidden")) dialog.showModal();
  else openScheduleDialog(new Date());
});
document.querySelector("#account-form").addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  storedAccounts.push({
    name: data.get("name").replace(/^@/, ""),
    platform: data.get("platform"),
    followers: Number(data.get("followers")),
    engagement: 4.8
  });
  localStorage.setItem("accounts", JSON.stringify(storedAccounts));
  dialog.close();
  event.currentTarget.reset();
  renderMetrics();
  renderAccounts();
});
document.querySelector("#platform-filter").addEventListener("change", renderVideos);

const scheduleDialog = document.querySelector("#schedule-dialog");
const scheduleForm = document.querySelector("#schedule-form");
let optimization = null;

function scheduleAccountOptions() {
  document.querySelector("#schedule-account").innerHTML = storedAccounts.map(account =>
    `<option value="${account.name}">@${account.name}</option>`
  ).join("");
}

async function loadSchedules() {
  try {
    const response = await fetch("/api/schedules");
    if (!response.ok) throw new Error("Falha ao carregar agenda");
    schedules = await response.json();
  } catch {
    try { schedules = JSON.parse(localStorage.getItem("schedules")) || []; }
    catch { schedules = []; }
  }
  renderCalendar();
  renderScheduleList();
}

async function persistSchedule(schedule) {
  try {
    const response = await fetch("/api/schedules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(schedule)
    });
    if (!response.ok) throw new Error("Falha ao criar agendamento");
  } catch {
    schedules.push({ ...schedule, id: crypto.randomUUID(), status:"scheduled", createdAt:new Date().toISOString() });
  }
  localStorage.setItem("schedules", JSON.stringify(schedules));
  await loadSchedules();
}

async function removeSchedule(id) {
  try {
    await fetch(`/api/schedules/${encodeURIComponent(id)}`, { method:"DELETE" });
  } catch {}
  schedules = schedules.filter(schedule => schedule.id !== id);
  localStorage.setItem("schedules", JSON.stringify(schedules));
  renderCalendar();
  renderScheduleList();
}

function formatScheduleDate(value) {
  return new Intl.DateTimeFormat("pt-BR", {
    day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit"
  }).format(new Date(value));
}

function renderCalendar() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  document.querySelector("#calendar-title").textContent =
    new Intl.DateTimeFormat("pt-BR", { month:"long", year:"numeric" }).format(calendarDate);

  const grid = document.querySelector("#calendar-grid");
  grid.replaceChildren();
  const firstDay = new Date(year, month, 1);
  const start = new Date(year, month, 1 - firstDay.getDay());
  const today = new Date();

  for (let index = 0; index < 42; index++) {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    const outside = day.getMonth() !== month;
    const isToday = day.toDateString() === today.toDateString();
    const cell = document.createElement("div");
    cell.className = `calendar-day${outside ? " outside" : ""}${isToday ? " today" : ""}`;
    cell.innerHTML = `<span class="day-number">${day.getDate()}</span>`;

    const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
    schedules.filter(schedule => {
      const scheduled = new Date(schedule.scheduledAt);
      return scheduled.getFullYear() === day.getFullYear()
        && scheduled.getMonth() === day.getMonth()
        && scheduled.getDate() === day.getDate();
    }).forEach(schedule => {
      const event = document.createElement("span");
      event.className = "calendar-event";
      event.textContent = `${new Date(schedule.scheduledAt).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})} ${schedule.title}`;
      cell.append(event);
    });
    cell.addEventListener("click", () => openScheduleDialog(day));
    void dayStart;
    grid.append(cell);
  }
}

function renderScheduleList() {
  const upcoming = [...schedules]
    .sort((a,b) => new Date(a.scheduledAt)-new Date(b.scheduledAt));
  const list = document.querySelector("#schedule-list");
  if (!upcoming.length) {
    list.innerHTML = `<p class="video-meta">Nenhum agendamento criado.</p>`;
    return;
  }
  list.innerHTML = upcoming.map(schedule => {
    const statusClass = `${schedule.status}-status`;
    const statusLabel = { scheduled:"Agendado", published:"Publicado", draft:"Rascunho" }[schedule.status] || schedule.status;
    return `<div class="schedule-item">
      <div class="video-name">${schedule.title}</div>
      <div class="schedule-meta">@${schedule.account} · ${schedule.platform}</div>
      <div class="schedule-meta">${formatScheduleDate(schedule.scheduledAt)}</div>
      <div class="schedule-actions"><span class="${statusClass}">${statusLabel}</span><button class="delete-schedule" data-id="${schedule.id}">Excluir</button></div>
    </div>`;
  }).join("");
  list.querySelectorAll(".delete-schedule").forEach(button => button.addEventListener("click", () => removeSchedule(button.dataset.id)));
}

function openScheduleDialog(day) {
  scheduleAccountOptions();
  const date = day || new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  scheduleForm.elements.scheduledAt.value = date.toISOString().slice(0,16);
  scheduleDialog.showModal();
}

document.querySelector("#new-schedule").addEventListener("click", () => openScheduleDialog(new Date()));
document.querySelector("#cancel-schedule").addEventListener("click", () => scheduleDialog.close());
document.querySelector("#previous-month").addEventListener("click", () => {
  calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth()-1, 1);
  renderCalendar();
});
document.querySelector("#next-month").addEventListener("click", () => {
  calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth()+1, 1);
  renderCalendar();
});
scheduleForm.addEventListener("submit", async event => {
  event.preventDefault();
  const data = new FormData(scheduleForm);
  await persistSchedule({
    title: data.get("title").trim(),
    account: data.get("account"),
    platform: data.get("platform"),
    scheduledAt: new Date(data.get("scheduledAt")).toISOString(),
    caption: data.get("caption").trim(),
    hook: data.get("hook")?.trim() || "",
    script: data.get("script")?.trim() || "",
    viralScore: optimization?.viralScore || null
  });
  scheduleDialog.close();
  scheduleForm.reset();
  optimization = null;
  document.querySelector("#viral-optimizer").classList.add("hidden");
});

document.querySelector("#optimize-post").addEventListener("click", async () => {
  const data = new FormData(scheduleForm);
  const input = {
    title: data.get("title").trim(),
    platform: data.get("platform"),
    caption: data.get("caption").trim()
  };
  if (!input.title) {
    scheduleForm.elements.title.focus();
    return;
  }

  const button = document.querySelector("#optimize-post");
  button.disabled = true;
  button.textContent = "Otimizando...";
  try {
    const response = await fetch("/api/content/optimize", {
      method:"POST",
      headers:{ "Content-Type":"application/json" },
      body:JSON.stringify(input)
    });
    if (!response.ok) throw new Error("Falha na otimizacao");
    optimization = await response.json();
    document.querySelector("#viral-score").textContent = `${optimization.viralScore}/100`;
    document.querySelector("#optimized-hook").value = optimization.hook;
    document.querySelector("#optimized-script").value = optimization.script;
    document.querySelector("#caption-variants").innerHTML = optimization.variants.map((variant,index) =>
      `<option value="${index}">${variant.label}</option>`
    ).join("");
    scheduleForm.elements.caption.value = optimization.variants[0].caption;
    document.querySelector("#viral-optimizer").classList.remove("hidden");
  } finally {
    button.disabled = false;
    button.textContent = "Otimizar para viralizar";
  }
});

document.querySelector("#caption-variants").addEventListener("change", event => {
  if (!optimization) return;
  scheduleForm.elements.caption.value = optimization.variants[Number(event.target.value)].caption;
});

renderMetrics(); renderChart(); renderTopVideos(); renderAccounts(); renderVideos(); scheduleAccountOptions(); loadSchedules();
