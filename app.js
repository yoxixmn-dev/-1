(() => {
  const data = window.APP_DATA;
  if (!data) throw new Error("The local dataset did not load. Check that data.js is beside index.html.");

  const number = new Intl.NumberFormat("ko-KR");
  const byId = (id) => document.getElementById(id);
  const years = [...new Set(data.deaths.map((item) => item.year))].sort((a, b) => a - b);
  const deathCounts = (year) => data.deaths.filter((item) => item.year === year);
  const totalDeaths = (year) => deathCounts(year).reduce((sum, item) => sum + item.count, 0);
  const totalConsultations = (year) => {
    const total = data.topics.find((item) => item.name === "계");
    return total.values[year - 2023];
  };
  const weeCount = (year) => data.wee.find((item) => item.year === year).total;
  const changePercent = (current, previous) => ((current / previous - 1) * 100).toFixed(1);

  function setText(id, value) {
    byId(id).textContent = value;
  }

  function svgElement(name, attrs = {}) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    return element;
  }

  function renderDeathChart(mode = "all") {
    const svg = byId("death-chart");
    const width = 860;
    const height = 315;
    const margin = { top: 12, right: 16, bottom: 38, left: 43 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const series = [
      { age: "10-14", label: "10–14세", color: "#d5a44f" },
      { age: "15-19", label: "15–19세", color: "#376d5a" },
    ].filter((item) => mode === "all" || item.age === mode);
    const maxValue = Math.max(...data.deaths.filter((item) => series.some((entry) => entry.age === item.age)).map((item) => item.count));
    const yMax = Math.ceil(maxValue / 50) * 50;
    const x = (index) => margin.left + (index / (years.length - 1)) * plotWidth;
    const y = (value) => margin.top + plotHeight - (value / yMax) * plotHeight;
    svg.replaceChildren();
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    for (let tick = 0; tick <= yMax; tick += 50) {
      const lineY = y(tick);
      svg.append(svgElement("line", { x1: margin.left, y1: lineY, x2: width - margin.right, y2: lineY, class: "chart-grid" }));
      const label = svgElement("text", { x: margin.left - 10, y: lineY + 3, "text-anchor": "end", class: "chart-axis-label" });
      label.textContent = number.format(tick);
      svg.append(label);
    }

    years.forEach((year, index) => {
      if (index % 5 !== 0 && year !== years[years.length - 1]) return;
      const label = svgElement("text", { x: x(index), y: height - 12, "text-anchor": "middle", class: "chart-axis-label" });
      label.textContent = String(year);
      svg.append(label);
    });

    series.forEach((entry) => {
      const points = years.map((year, index) => {
        const row = deathCounts(year).find((item) => item.age === entry.age);
        return [x(index), y(row.count)];
      });
      svg.append(svgElement("polyline", {
        points: points.map((point) => point.join(",")).join(" "),
        class: "chart-line",
        stroke: entry.color,
      }));
      const last = points[points.length - 1];
      svg.append(svgElement("circle", { cx: last[0], cy: last[1], r: 4.5, fill: entry.color, class: "chart-point" }));
    });

    const legend = byId("death-legend");
    legend.replaceChildren();
    for (const item of series) {
      const label = document.createElement("span");
      label.className = "legend-item";
      const swatch = document.createElement("span");
      swatch.className = "legend-swatch";
      swatch.style.backgroundColor = item.color;
      label.append(swatch, document.createTextNode(item.label));
      legend.append(label);
    }
  }

  function renderTopicChart(year) {
    const target = byId("topic-chart");
    const values = data.topics
      .filter((item) => item.name !== "계")
      .map((item) => ({ name: item.name, count: item.values[year - 2023] }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    const max = values[0].count;
    target.replaceChildren();

    values.forEach((item) => {
      const row = document.createElement("div");
      row.className = "bar-row";
      const label = document.createElement("span");
      label.className = "bar-label";
      label.textContent = item.name;
      const track = document.createElement("span");
      track.className = "bar-track";
      track.setAttribute("aria-label", `${item.name} ${number.format(item.count)}건`);
      const fill = document.createElement("span");
      fill.className = "bar-fill";
      fill.style.width = `${(item.count / max) * 100}%`;
      track.append(fill);
      const value = document.createElement("span");
      value.className = "bar-value";
      value.textContent = number.format(item.count);
      row.append(label, track, value);
      target.append(row);
    });
  }

  function renderReasons() {
    const target = byId("reason-chart");
    const max = Math.max(...data.reasons.map((item) => item.value));
    target.replaceChildren();
    data.reasons.forEach((item) => {
      const row = document.createElement("div");
      row.className = "reason-row";
      const top = document.createElement("div");
      top.className = "reason-top";
      const label = document.createElement("span");
      label.textContent = item.name;
      const value = document.createElement("strong");
      value.textContent = `${item.value.toFixed(1)}%`;
      top.append(label, value);
      const track = document.createElement("div");
      track.className = "reason-track";
      const fill = document.createElement("div");
      fill.className = "reason-fill";
      fill.style.width = `${(item.value / max) * 100}%`;
      track.append(fill);
      row.append(top, track);
      target.append(row);
    });
  }

  function renderComparison() {
    const target = byId("comparison-table");
    target.replaceChildren();
    [2023, 2024, 2025].forEach((year) => {
      const row = document.createElement("tr");
      [String(year), number.format(totalDeaths(year)), number.format(totalConsultations(year)), number.format(weeCount(year))].forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      });
      target.append(row);
    });

    const previous = 2024;
    const current = 2025;
    setText("comparison-deaths", `+${changePercent(totalDeaths(current), totalDeaths(previous))}%`);
    setText("comparison-consultations", `${changePercent(totalConsultations(current), totalConsultations(previous))}%`);
    setText("comparison-wee", `+${changePercent(weeCount(current), weeCount(previous))}%`);
  }

  function renderWeeChart() {
    const svg = byId("wee-chart");
    const width = 620;
    const height = 190;
    const margin = { top: 12, right: 20, bottom: 30, left: 44 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const maxValue = 10000;
    const x = (index) => margin.left + (index / (data.wee.length - 1)) * plotWidth;
    const y = (value) => margin.top + plotHeight - (value / maxValue) * plotHeight;
    svg.replaceChildren();
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    for (let tick = 0; tick <= maxValue; tick += 2500) {
      const lineY = y(tick);
      svg.append(svgElement("line", { x1: margin.left, y1: lineY, x2: width - margin.right, y2: lineY, class: "chart-grid" }));
      const label = svgElement("text", { x: margin.left - 8, y: lineY + 3, "text-anchor": "end", class: "chart-axis-label" });
      label.textContent = number.format(tick);
      svg.append(label);
    }

    const points = data.wee.map((item, index) => [x(index), y(item.total)]);
    svg.append(svgElement("polyline", {
      points: points.map((point) => point.join(",")).join(" "),
      class: "chart-line",
      stroke: "#7694a2",
    }));
    [0, data.wee.length - 1].forEach((index) => {
      const point = points[index];
      svg.append(svgElement("circle", { cx: point[0], cy: point[1], r: 4, fill: "#7694a2", class: "chart-point" }));
      const label = svgElement("text", {
        x: point[0],
        y: height - 8,
        "text-anchor": index === 0 ? "start" : "end",
        class: "chart-axis-label",
      });
      label.textContent = String(data.wee[index].year);
      svg.append(label);
    });

    const first = data.wee[0].total;
    const last = data.wee[data.wee.length - 1].total;
    setText("wee-growth", `약 ${(last / first).toFixed(1)}배`);
    setText("wee-first", number.format(first));
    setText("wee-last", number.format(last));
  }

  const regions = [...new Set(data.centers.map((item) => item.region))].sort((a, b) => a.localeCompare(b, "ko"));
  let visibleCenters = 9;

  function renderDirectory() {
    const region = byId("region-filter").value;
    const query = byId("center-search").value.trim().toLocaleLowerCase("ko");
    const matches = data.centers.filter((item) => {
      const inRegion = !region || item.region === region;
      const searchable = `${item.name} ${item.address} ${item.phone}`.toLocaleLowerCase("ko");
      return inRegion && searchable.includes(query);
    });
    const target = byId("center-list");
    target.replaceChildren();
    setText("directory-count", `${number.format(matches.length)}건의 센터 목록`);
    byId("load-more").hidden = matches.length <= visibleCenters;

    if (matches.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "조건에 맞는 센터를 찾지 못했습니다. 다른 지역이나 검색어를 입력해 주세요.";
      target.append(empty);
      return;
    }

    matches.slice(0, visibleCenters).forEach((item) => {
      const card = document.createElement("article");
      card.className = "center-card";
      const regionLabel = document.createElement("p");
      regionLabel.className = "center-region";
      regionLabel.textContent = item.region;
      const name = document.createElement("h4");
      name.textContent = item.name;
      const address = document.createElement("p");
      address.className = "center-address";
      address.textContent = item.address || "주소 정보 없음";
      const phone = document.createElement("div");
      phone.className = "center-phone";
      if (/^[0-9 -]+$/.test(item.phone)) {
        const link = document.createElement("a");
        link.href = `tel:${item.phone.replace(/[ -]/g, "")}`;
        link.textContent = item.phone || "전화 정보 없음";
        phone.append(link);
      } else {
        phone.textContent = item.phone || "전화 정보 없음";
      }
      card.append(regionLabel, name, address, phone);
      target.append(card);
    });
  }

  function init() {
    const latestYear = Math.max(...years);
    const deathsNow = totalDeaths(latestYear);
    const deathsBefore = totalDeaths(latestYear - 1);
    const older = deathCounts(latestYear).find((item) => item.age === "15-19").count;
    setText("latest-deaths", number.format(deathsNow));
    setText("death-change", `+${changePercent(deathsNow, deathsBefore)}%`);
    setText("latest-consultations", number.format(totalConsultations(2025)));
    setText("latest-wee", number.format(weeCount(2025)));
    setText("older-share", ((older / deathsNow) * 100).toFixed(0));
    setText("age-insight", `2024년보다 ${number.format(older - deathCounts(latestYear - 1).find((item) => item.age === "15-19").count)}명 늘었습니다. 반면 10–14세 사망자 수는 전년보다 줄었습니다.`);

    document.querySelectorAll("[data-age]").forEach((button) => {
      button.addEventListener("click", () => {
        document.querySelectorAll("[data-age]").forEach((item) => {
          const selected = item === button;
          item.classList.toggle("is-selected", selected);
          item.setAttribute("aria-pressed", String(selected));
        });
        renderDeathChart(button.dataset.age);
      });
    });
    document.querySelectorAll("[data-topic-year]").forEach((button) => {
      button.addEventListener("click", () => {
        document.querySelectorAll("[data-topic-year]").forEach((item) => {
          const selected = item === button;
          item.classList.toggle("is-selected", selected);
          item.setAttribute("aria-pressed", String(selected));
        });
        renderTopicChart(Number(button.dataset.topicYear));
      });
    });

    renderDeathChart();
    renderTopicChart(2025);
    renderReasons();
    renderComparison();
    renderWeeChart();

    const select = byId("region-filter");
    regions.forEach((region) => {
      const option = document.createElement("option");
      option.value = region;
      option.textContent = region;
      select.append(option);
    });
    select.addEventListener("change", () => {
      visibleCenters = 9;
      renderDirectory();
    });
    byId("center-search").addEventListener("input", () => {
      visibleCenters = 9;
      renderDirectory();
    });
    byId("load-more").addEventListener("click", () => {
      visibleCenters += 9;
      renderDirectory();
    });
    renderDirectory();

    const sourceList = byId("source-list");
    Object.values(data.sources).forEach((source) => {
      const item = document.createElement("li");
      item.textContent = source;
      sourceList.append(item);
    });
  }

  init();
})();
