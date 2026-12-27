import { accounts, videos, growth } from "./data.js";

const formatCompact = new Intl.NumberFormat("pt-BR", { notation:"compact", maximumFractionDigits:1 });
let storedAccounts = loadAccounts();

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
}));

const dialog = document.querySelector("#account-dialog");
document.querySelector("#add-account").addEventListener("click", () => dialog.showModal());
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

renderMetrics(); renderChart(); renderTopVideos(); renderAccounts(); renderVideos();
