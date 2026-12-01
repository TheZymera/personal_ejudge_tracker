const STORAGE_KEY_PARALLEL = "algocode_selected_parallel_v1";
const STORAGE_KEY_TRACK_PREFIX = "algocode_selected_track_";
const STORAGE_KEY_USER_PREFIX = "algocode_selected_user_";
const STORAGE_KEY_CACHE_PREFIX = "algocode_raw_cache_";
const REQUEST_TIMEOUT_MS = 15000;

let selectedParallelId =
  localStorage.getItem(STORAGE_KEY_PARALLEL) || "b_fall_2026";
if (!PARALLELS.some((p) => p.id === selectedParallelId)) {
  selectedParallelId = "b_fall_2026";
}

let selectedTargetName =
  localStorage.getItem(STORAGE_KEY_USER_PREFIX + selectedParallelId) || "";
let parsedStandingsState = null;
let activeRequestId = 0;

const statusEl = document.getElementById("statusText");
const debugBox = document.getElementById("debugBox");
const searchInput = document.getElementById("searchInput");
const searchClear = document.getElementById("searchClear");
const searchDropdown = document.getElementById("searchDropdown");
const userTitleEl = document.getElementById("userTitle");
const parallelSliderEl = document.getElementById("parallelSlider");
const sliderThumbEl = document.getElementById("sliderThumb");
const activeParallelTagEl = document.getElementById("activeParallelTag");

const trackSelectorBlockEl = document.getElementById("trackSelectorBlock");
const trackWrapperEl = document.getElementById("trackWrapper");
const trackDropdownBtnEl = document.getElementById("trackDropdownBtn");
const trackCurrentTitleEl = document.getElementById("trackCurrentTitle");
const trackCountBadgeEl = document.getElementById("trackCountBadge");
const trackDropdownMenuEl = document.getElementById("trackDropdownMenu");

function getCurrentParallel() {
  return (
    PARALLELS.find((p) => p.id === selectedParallelId) || PARALLELS[3]
  );
}

function getCurrentTrack(parallel = getCurrentParallel()) {
  const savedTrackId = localStorage.getItem(
    STORAGE_KEY_TRACK_PREFIX + parallel.id
  );
  return (
    parallel.tracks.find((t) => t.id === savedTrackId) || parallel.tracks[0]
  );
}

function closeTrackDropdown() {
  trackWrapperEl.classList.remove("open");
  trackDropdownBtnEl.setAttribute("aria-expanded", "false");
}

function toggleTrackDropdown() {
  const isOpen = trackWrapperEl.classList.toggle("open");
  trackDropdownBtnEl.setAttribute("aria-expanded", String(isOpen));
}

function initParallelSlider() {
  PARALLELS.forEach((parallel, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "slider-option";
    btn.textContent = parallel.label;
    btn.dataset.id = parallel.id;
    btn.dataset.index = index;
    btn.addEventListener("click", () => selectParallel(parallel.id));
    parallelSliderEl.appendChild(btn);
  });
  updateSliderUI();
  updateTrackSelectorUI();
}

function updateSliderUI() {
  const idx = PARALLELS.findIndex((p) => p.id === selectedParallelId);
  const safeIdx = idx >= 0 ? idx : 0;
  sliderThumbEl.style.transform = `translateX(${safeIdx * 100}%)`;

  const buttons = parallelSliderEl.querySelectorAll(".slider-option");
  buttons.forEach((btn, i) => {
    btn.classList.toggle("active", i === safeIdx);
  });

  const currentParallel = getCurrentParallel();
  const currentTrack = getCurrentTrack(currentParallel);
  activeParallelTagEl.textContent =
    currentParallel.tracks.length > 1
      ? `${currentParallel.fullName} · ${currentTrack.title}`
      : currentParallel.fullName;
}

function updateTrackSelectorUI() {
  const parallel = getCurrentParallel();
  closeTrackDropdown();

  if (parallel.tracks.length <= 1) {
    trackSelectorBlockEl.style.display = "none";
    trackDropdownMenuEl.innerHTML = "";
    return;
  }

  const currentTrack = getCurrentTrack(parallel);
  trackSelectorBlockEl.style.display = "block";
  trackCurrentTitleEl.textContent = currentTrack.title;
  trackCountBadgeEl.textContent = `${parallel.tracks.length} вар.`;

  trackDropdownMenuEl.innerHTML = parallel.tracks
    .map(
      (track) => `
      <button
        type="button"
        class="track-option-item ${track.id === currentTrack.id ? "active" : ""}"
        data-track-id="${track.id}"
        role="option"
        aria-selected="${track.id === currentTrack.id}"
      >
        <span>${track.title}</span>
        <span class="track-check">✓</span>
      </button>
    `
    )
    .join("");
}

function loadCachedTrackData(trackId) {
  parsedStandingsState = null;
  const cachedRaw = localStorage.getItem(STORAGE_KEY_CACHE_PREFIX + trackId);

  if (cachedRaw) {
    try {
      parsedStandingsState = processAllStandings(JSON.parse(cachedRaw));
      renderDashboard(
        buildUserView(parsedStandingsState, selectedTargetName)
      );
      return;
    } catch (e) {
      // Игнорируем поврежденный кэш
    }
  }

  renderDashboard({
    myStats: null,
    totalParticipants: 0,
    contests: [],
    searchedName: selectedTargetName,
    notFoundInTrack: false
  });
}

function selectParallel(parallelId) {
  if (parallelId === selectedParallelId && parsedStandingsState) return;

  selectedParallelId = parallelId;
  localStorage.setItem(STORAGE_KEY_PARALLEL, parallelId);

  selectedTargetName =
    localStorage.getItem(STORAGE_KEY_USER_PREFIX + parallelId) || "";

  searchInput.value = "";
  searchClear.style.display = "none";
  searchDropdown.style.display = "none";

  updateSliderUI();
  updateTrackSelectorUI();

  const currentTrack = getCurrentTrack();
  loadCachedTrackData(currentTrack.id);
  loadStandings();
}

function selectTrack(trackId) {
  const parallel = getCurrentParallel();
  const currentTrack = getCurrentTrack(parallel);
  closeTrackDropdown();

  if (trackId === currentTrack.id && parsedStandingsState) return;

  localStorage.setItem(STORAGE_KEY_TRACK_PREFIX + parallel.id, trackId);

  searchInput.value = "";
  searchClear.style.display = "none";
  searchDropdown.style.display = "none";

  updateSliderUI();
  updateTrackSelectorUI();

  loadCachedTrackData(trackId);
  loadStandings();
}

function setStatus(text) {
  statusEl.textContent = text;
}

function showDebug(title, details) {
  debugBox.style.display = "block";
  debugBox.innerHTML = `<b>${title}</b><br>${details}`;
}

function hideDebug() {
  debugBox.style.display = "none";
  debugBox.innerHTML = "";
}

async function fetchJson(targetJsonUrl) {
  const proxyUrl =
    APPS_SCRIPT_URL + "?url=" + encodeURIComponent(targetJsonUrl);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(proxyUrl, {
      signal: controller.signal,
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const text = await response.text();

    try {
      return JSON.parse(text);
    } catch (error) {
      throw new Error(
        "Apps Script вернул не JSON. Начало ответа: " +
          text.slice(0, 200)
      );
    }
  } finally {
    clearTimeout(timer);
  }
}

function processAllStandings(data) {
  if (!data || !Array.isArray(data.users) || !Array.isArray(data.contests)) {
    throw new Error("В JSON нет массивов users или contests");
  }

  const users = data.users.map((u) => ({ ...u }));
  const contests = data.contests;

  if (!users.length || !contests.length) {
    throw new Error("JSON пустой: нет пользователей или контестов");
  }

  const problemStats = contests.map((contest) => {
    return (contest.problems || []).map(() => ({
      solvedCount: 0
    }));
  });

  users.forEach((user) => {
    let totalScore = 0;
    let totalPenalty = 0;

    contests.forEach((contest, contestIndex) => {
      const results = (contest.users && contest.users[user.id]) || [];

      (contest.problems || []).forEach((problem, problemIndex) => {
        const result = results[problemIndex];
        if (!result) return;

        const score = Number(result.score) || 0;
        const penalty = Number(result.penalty) || 0;

        totalScore += score;

        if (score !== 0) {
          totalPenalty += penalty;
        }

        if (score > 0) {
          problemStats[contestIndex][problemIndex].solvedCount++;
        }
      });
    });

    user.totalScore = totalScore;
    user.totalPenalty = totalPenalty;
  });

  const sortedUsers = [...users].sort((a, b) => {
    if (b.totalScore !== a.totalScore) {
      return b.totalScore - a.totalScore;
    }
    if (a.totalPenalty !== b.totalPenalty) {
      return a.totalPenalty - b.totalPenalty;
    }
    return String(a.name).localeCompare(String(b.name));
  });

  sortedUsers.forEach((user, index) => {
    user.overallRank = index + 1;
  });

  const groups = {};
  sortedUsers.forEach((user) => {
    const group = user.group_short || "?";
    if (!groups[group]) groups[group] = [];
    groups[group].push(user);
  });

  Object.values(groups).forEach((groupUsers) => {
    groupUsers.forEach((user, index) => {
      user.groupRank = index + 1;
      user.groupTotal = groupUsers.length;
    });
  });

  return {
    sortedUsers,
    contests,
    problemStats
  };
}

function buildUserView(state, targetName) {
  const { sortedUsers, contests, problemStats } = state;
  const parallel = getCurrentParallel();
  const track = getCurrentTrack(parallel);

  if (!targetName) {
    return {
      myStats: null,
      totalParticipants: sortedUsers.length,
      contests: [],
      searchedName: "",
      notFoundInTrack: false
    };
  }

  let me = sortedUsers.find(
    (user) =>
      String(user.name || "").trim().toLowerCase() ===
      targetName.trim().toLowerCase()
  );

  if (!me) {
    me = sortedUsers.find((user) =>
      String(user.name || "")
        .toLowerCase()
        .includes(targetName.trim().toLowerCase())
    );
  }

  if (!me) {
    return {
      myStats: null,
      totalParticipants: sortedUsers.length,
      contests: [],
      searchedName: targetName,
      notFoundInTrack: true
    };
  }

  const parsedContests = contests.map((contest, contestIndex) => {
    const myResults = (contest.users && contest.users[me.id]) || [];
    const explicitId = Number(
      contest.ejudge_id || contest.contest_id || contest.id
    );
    const contestId =
      explicitId >= 10000
        ? explicitId
        : track.baseContestId
        ? track.baseContestId + (contests.length - 1 - contestIndex)
        : null;

    const problems = (contest.problems || []).map(
      (problem, problemIndex) => {
        const result = myResults[problemIndex] || {};
        const score = Number(result.score) || 0;
        const penalty = Number(result.penalty) || 0;

        return {
          label: problem.short || String.fromCharCode(65 + problemIndex),
          title: problem.long || "",
          solvedByMe: score > 0,
          attemptedByMe:
            score === 0 &&
            (penalty > 0 ||
              result.verdict === "RJ" ||
              result.verdict === "IG" ||
              result.verdict === "PR" ||
              result.verdict === "AC" ||
              result.verdict === "SM" ||
              result.verdict === "SV" ||
              result.verdict === "DQ"),
          totalSolves: problemStats[contestIndex][problemIndex].solvedCount
        };
      }
    );

    return {
      title: contest.title || `Контест ${contestIndex + 1}`,
      contestId,
      standingsUrl: track.standingsUrl,
      problems
    };
  });

  return {
    myStats: {
      name: me.name,
      rank: me.overallRank,
      group: me.group_short || "?",
      groupRank: me.groupRank,
      groupTotal: me.groupTotal,
      solved: me.totalScore,
      penalty: me.totalPenalty
    },
    totalParticipants: sortedUsers.length,
    contests: parsedContests,
    searchedName: targetName,
    notFoundInTrack: false
  };
}

function renderDashboard(viewData) {
  const container = document.getElementById("contestList");

  if (!viewData.myStats) {
    userTitleEl.textContent = viewData.notFoundInTrack
      ? viewData.searchedName
      : "Участник не выбран";
    document.getElementById("rankVal").textContent = "—";
    document.getElementById("totalUsersMeta").textContent =
      viewData.totalParticipants
        ? `Из ${viewData.totalParticipants} чел.`
        : "Из — чел.";

    document.getElementById("groupRankVal").textContent = "—";
    document.getElementById("groupLabel").textContent = "Место в группе";
    document.getElementById("groupUsersMeta").textContent = "Из — чел.";

    document.getElementById("solvedVal").textContent = "—";
    document.getElementById("penaltyMeta").textContent = "Штраф: —";

    document.getElementById("contestsHeader").textContent = "Контесты";
    container.innerHTML = viewData.notFoundInTrack
      ? `<div class="empty-prompt">Участник «${viewData.searchedName}» не найден в этой таблице. Выберите другого участника в поиске выше или переключите таблицу контестов.</div>`
      : `<div class="empty-prompt">Выберите параллель и введите фамилию или имя в поиске выше, чтобы увидеть статистику и рекомендации.</div>`;
    return;
  }

  userTitleEl.textContent = viewData.myStats.name;
  document.getElementById("rankVal").textContent = viewData.myStats.rank;
  document.getElementById("totalUsersMeta").textContent =
    `Из ${viewData.totalParticipants} чел.`;

  document.getElementById("groupRankVal").textContent =
    viewData.myStats.groupRank || "—";

  document.getElementById("groupLabel").textContent =
    `Место в гр. ${viewData.myStats.group}`;

  document.getElementById("groupUsersMeta").textContent =
    viewData.myStats.groupTotal
      ? `Из ${viewData.myStats.groupTotal} чел.`
      : "Из — чел.";

  document.getElementById("solvedVal").textContent = viewData.myStats.solved;
  document.getElementById("penaltyMeta").textContent =
    `Штраф: ${viewData.myStats.penalty}`;

  const contests = viewData.contests || [];
  document.getElementById("contestsHeader").textContent =
    `Контесты (${contests.length})`;

  container.innerHTML = "";

  contests.forEach((contest, idx) => {
    const totalProblems = contest.problems.length;
    const solvedProblems = contest.problems.filter(
      (problem) => problem.solvedByMe
    ).length;

    const percent = totalProblems
      ? Math.round((solvedProblems / totalProblems) * 100)
      : 0;

    const unsolved = contest.problems
      .filter((problem) => !problem.solvedByMe)
      .sort((a, b) => b.totalSolves - a.totalSolves);

    const firstNext = unsolved[0] || null;
    const secondNext = unsolved[1] || null;

    const formatProblem = (problem) =>
      problem.title
        ? `Задача ${problem.label} «${problem.title}»`
        : `Задача ${problem.label}`;

    let recommendation = "";

    if (!firstNext) {
      recommendation = `
        <div class="next-box">
          <div class="all-done">✓ Все задачи контеста решены!</div>
        </div>
      `;
    } else {
      recommendation = `
        <div class="next-box">
          <div class="next-primary">
            🎯 Следующая: ${formatProblem(firstNext)} — решили ${firstNext.totalSolves} чел.
          </div>
          <div class="next-secondary">
            ${
              secondNext
                ? `После неё: ${formatProblem(secondNext)} (решили ${secondNext.totalSolves} чел.)`
                : "Это последняя нерешённая задача в контесте!"
            }
          </div>
        </div>
      `;
    }

    const pills = contest.problems
      .map((problem) => {
        const isTarget =
          firstNext &&
          problem.label === firstNext.label &&
          !problem.solvedByMe;

        let className = "pill";

        if (problem.solvedByMe) {
          className += " ac";
        } else if (problem.attemptedByMe) {
          className += " wa";
        }

        if (isTarget) {
          className += " next-target";
        }

        const tooltip = problem.title
          ? `${problem.label}: ${problem.title}`
          : problem.label;

        return `
          <span class="${className}" title="${tooltip}">
            ${problem.label} (${problem.totalSolves})
          </span>
        `;
      })
      .join("");

    const linkHref = contest.contestId
      ? `https://ejudge.old.algocode.ru/cgi-bin/new-client?contest_id=${contest.contestId}`
      : contest.standingsUrl;
    const linkText = contest.contestId
      ? `Открыть контест #${contest.contestId} в ejudge →`
      : `Открыть таблицу контеста →`;
    const idTagHtml = contest.contestId
      ? `<div class="contest-id-tag">Contest ID: ${contest.contestId}</div>`
      : "";

    const card = document.createElement("div");
    card.className = `contest-card bg-${idx % 6}`;
    card.innerHTML = `
      <div class="contest-top">
        <div>
          <div class="contest-name">${contest.title}</div>
          ${idTagHtml}
        </div>

        <div class="contest-badge ${
          totalProblems && solvedProblems === totalProblems ? "done" : ""
        }">
          ${solvedProblems} из ${totalProblems}
        </div>
      </div>

      <div class="progress-track">
        <div class="progress-fill" style="width: ${percent}%"></div>
      </div>

      ${recommendation}

      <div class="prob-pills">${pills}</div>

      <a class="contest-link" href="${linkHref}" target="_blank" rel="noopener">
        ${linkText}
      </a>
    `;

    container.appendChild(card);
  });
}

function selectParticipant(name) {
  selectedTargetName = name;
  localStorage.setItem(
    STORAGE_KEY_USER_PREFIX + selectedParallelId,
    name
  );
  searchInput.value = "";
  searchClear.style.display = "none";
  searchDropdown.style.display = "none";

  if (parsedStandingsState) {
    const viewData = buildUserView(
      parsedStandingsState,
      selectedTargetName
    );
    renderDashboard(viewData);
  }
}

function renderSearchDropdown(query) {
  if (!parsedStandingsState) return;
  const q = query.trim().toLowerCase();

  if (!q) {
    searchDropdown.style.display = "none";
    return;
  }

  const matches = parsedStandingsState.sortedUsers
    .filter((u) => String(u.name || "").toLowerCase().includes(q))
    .slice(0, 25);

  if (!matches.length) {
    searchDropdown.innerHTML = `
      <div class="search-item">
        <span class="search-item-meta">Ничего не найдено</span>
      </div>
    `;
    searchDropdown.style.display = "block";
    return;
  }

  searchDropdown.innerHTML = matches
    .map(
      (u) => `
      <div class="search-item" data-name="${String(u.name).replace(/"/g, "&quot;")}">
        <span class="search-item-name">${u.name}</span>
        <span class="search-item-meta">#${u.overallRank} • гр. ${u.group_short || "?"} • ${u.totalScore} зад.</span>
      </div>
    `
    )
    .join("");

  searchDropdown.style.display = "block";
}

trackDropdownBtnEl.addEventListener("click", (e) => {
  e.stopPropagation();
  searchDropdown.style.display = "none";
  toggleTrackDropdown();
});

trackDropdownMenuEl.addEventListener("click", (e) => {
  const item = e.target.closest(".track-option-item[data-track-id]");
  if (item) {
    selectTrack(item.getAttribute("data-track-id"));
  }
});

searchInput.addEventListener("input", (e) => {
  const val = e.target.value;
  searchClear.style.display = val ? "flex" : "none";
  renderSearchDropdown(val);
});

searchInput.addEventListener("focus", () => {
  closeTrackDropdown();
  if (searchInput.value.trim()) {
    renderSearchDropdown(searchInput.value);
  }
});

searchClear.addEventListener("click", () => {
  searchInput.value = "";
  searchClear.style.display = "none";
  searchDropdown.style.display = "none";
  searchInput.focus();
});

searchDropdown.addEventListener("click", (e) => {
  const item = e.target.closest(".search-item[data-name]");
  if (item) {
    selectParticipant(item.getAttribute("data-name"));
  }
});

document.addEventListener("click", (e) => {
  if (!document.getElementById("searchWrapper").contains(e.target)) {
    searchDropdown.style.display = "none";
  }
  if (!trackWrapperEl.contains(e.target)) {
    closeTrackDropdown();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeTrackDropdown();
    searchDropdown.style.display = "none";
  }
});

async function loadStandings() {
  const requestId = ++activeRequestId;
  const parallel = getCurrentParallel();
  const track = getCurrentTrack(parallel);

  hideDebug();
  const loadingLabel =
    parallel.tracks.length > 1
      ? `${parallel.label} (${track.title})`
      : parallel.label;
  setStatus(`Загружаю ${loadingLabel}...`);

  try {
    const json = await fetchJson(track.jsonUrl);
    if (requestId !== activeRequestId) return;

    parsedStandingsState = processAllStandings(json);

    try {
      localStorage.setItem(
        STORAGE_KEY_CACHE_PREFIX + track.id,
        JSON.stringify(json)
      );
    } catch (storageErr) {
      console.warn("Не удалось сохранить кэш:", storageErr);
    }

    const viewData = buildUserView(
      parsedStandingsState,
      selectedTargetName
    );
    renderDashboard(viewData);

    const time = new Date().toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit"
    });

    const loadedLabel =
      parallel.tracks.length > 1
        ? `${parallel.label} · ${track.title}`
        : parallel.fullName;
    setStatus(`${loadedLabel} • актуально на ${time}`);
  } catch (error) {
    if (requestId !== activeRequestId) return;
    console.error("Ошибка:", error);
    setStatus("Не удалось обновить данные");
    showDebug("Ошибка загрузки", error.message);
  }
}

// Инициализация интерфейса
initParallelSlider();
loadCachedTrackData(getCurrentTrack().id);
loadStandings();