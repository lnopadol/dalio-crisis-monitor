/* ===== DALIO CRISIS MONITOR V2 — APP.JS ===== */
/* Chart.js loaded via CDN */

(function () {
  "use strict";

  // ============================================================
  // DATA
  // ============================================================
  const DATA = {
    gold: { price: 5158.70, changePct: 1.58, yearLow: 2882.50, yearHigh: 5626.80 },
    silver: { price: 84.31, changePct: 2.59, yearLow: 28.31, yearHigh: 121.30 },
    dxy: { price: 98.86, changePct: -0.13, yearLow: 95.55, yearHigh: 104.68 },
    goldSilverRatio: 61.19,
    yields: { "1m": 3.75, "3m": 3.70, "1y": 3.59, "2y": 3.57, "5y": 3.72, "10y": 4.13, "30y": 4.74 },
    m2: { value: 22442.1, yoyPct: 4.28, prior: 21519.7 },
    monetaryBase: { value: 5402.5, yoyPct: -3.75 },
    fedAssets: { billions: 6629, rmpIncrease: 93 },
    debt: { national: 38.5, toGdp: 122.3, projected: 126.8, interestFY25: 970, interestFY26: 1000, weekly: 11, decade: 16.2 },
    cpi: 326.588,
    crisisScore: 68
  };

  // Weekly history — pre-seeded
  let weeklyHistory = [
    { date: "2026-01-14", crisisScore: 58, gold: 2882, silver: 33, dxy: 104.2, m2Growth: 3.9, debtToGdp: 120.5, tenYearYield: 4.65, fedAssets: 6757 },
    { date: "2026-01-20", crisisScore: 62, gold: 3100, silver: 40, dxy: 103.1, m2Growth: 4.0, debtToGdp: 121.0, tenYearYield: 4.55, fedAssets: 6720 },
    { date: "2026-02-03", crisisScore: 64, gold: 3500, silver: 55, dxy: 101.5, m2Growth: 4.1, debtToGdp: 121.5, tenYearYield: 4.40, fedAssets: 6606 },
    { date: "2026-02-17", crisisScore: 66, gold: 4200, silver: 70, dxy: 99.8, m2Growth: 4.2, debtToGdp: 122.0, tenYearYield: 4.20, fedAssets: 6613 },
    { date: "2026-03-03", crisisScore: 67, gold: 4800, silver: 78, dxy: 99.2, m2Growth: 4.25, debtToGdp: 122.3, tenYearYield: 4.06, fedAssets: 6629 },
    { date: "2026-03-08", crisisScore: 68, gold: 5159, silver: 84, dxy: 98.9, m2Growth: 4.28, debtToGdp: 122.3, tenYearYield: 4.13, fedAssets: 6629 }
  ];

  // Chart instances store
  const charts = {};

  // ============================================================
  // THEME
  // ============================================================
  let currentTheme = "dark";

  function getThemeColors() {
    const isDark = currentTheme === "dark";
    return {
      gridColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)",
      textColor: isDark ? "#9ca3af" : "#6b7280",
      tooltipBg: isDark ? "#1a2332" : "#ffffff",
      tooltipText: isDark ? "#e5e7eb" : "#1a1a2e",
      tooltipBorder: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"
    };
  }

  window.toggleTheme = function () {
    currentTheme = currentTheme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", currentTheme);
    const icon = document.getElementById("themeIcon");
    if (currentTheme === "light") {
      icon.innerHTML = '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
    } else {
      icon.innerHTML = '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>';
    }
    rebuildAllCharts();
  };

  // ============================================================
  // TABS
  // ============================================================
  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");
  let chartsInitialized = {};

  tabButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const tab = btn.dataset.tab;
      tabButtons.forEach(function (b) { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
      tabPanels.forEach(function (p) { p.classList.remove("active"); });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      document.getElementById("panel-" + tab).classList.add("active");
      initTabCharts(tab);
    });
  });

  function initTabCharts(tab) {
    if (chartsInitialized[tab]) return;
    chartsInitialized[tab] = true;
    switch (tab) {
      case "metals": initMetalsCharts(); break;
      case "debt": initDebtCharts(); break;
      case "monetary": initMonetaryCharts(); break;
      case "capitalwars": initCapitalWarsCharts(); break;
      case "currency": initCurrencyCharts(); break;
      case "portfolio": initPortfolioCharts(); break;
    }
  }

  // ============================================================
  // CHART DEFAULTS
  // ============================================================
  function chartDefaults() {
    const tc = getThemeColors();
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tc.tooltipBg,
          titleColor: tc.tooltipText,
          bodyColor: tc.tooltipText,
          borderColor: tc.tooltipBorder,
          borderWidth: 1,
          padding: 10,
          cornerRadius: 6,
          titleFont: { family: "Inter", weight: "600" },
          bodyFont: { family: "JetBrains Mono" }
        }
      },
      scales: {
        x: {
          grid: { color: tc.gridColor, drawBorder: false },
          ticks: { color: tc.textColor, font: { family: "Inter", size: 10 } }
        },
        y: {
          grid: { color: tc.gridColor, drawBorder: false },
          ticks: { color: tc.textColor, font: { family: "JetBrains Mono", size: 10 } }
        }
      }
    };
  }

  function noAxes() {
    return {
      x: { display: false },
      y: { display: false }
    };
  }

  // ============================================================
  // GAUGE (Overview) — clean arc-based design
  // ============================================================
  function drawGauge(score) {
    const svg = document.getElementById("gaugeChart");
    if (!svg) return;
    const cx = 150, cy = 140, r = 110;
    const trackWidth = 22;
    const startAngle = Math.PI * 0.8;   // ~216 degrees — sweeps from lower-left
    const endAngle = Math.PI * 2.2;     // ~396 degrees — to lower-right
    const totalSweep = endAngle - startAngle; // ~252 degrees

    function polarToCart(angle, radius) {
      radius = radius || r;
      return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
    }

    function arcPath(a1, a2, radius) {
      radius = radius || r;
      var p1 = polarToCart(a1, radius);
      var p2 = polarToCart(a2, radius);
      var sweep = a2 - a1;
      var large = sweep > Math.PI ? 1 : 0;
      return "M " + p1.x + " " + p1.y + " A " + radius + " " + radius + " 0 " + large + " 1 " + p2.x + " " + p2.y;
    }

    // Color zones: green 0-25, yellow 25-50, orange 50-75, red 75-100
    var zones = [
      { pct0: 0,    pct1: 0.25, color: "#22c55e" },
      { pct0: 0.25, pct1: 0.50, color: "#eab308" },
      { pct0: 0.50, pct1: 0.75, color: "#f97316" },
      { pct0: 0.75, pct1: 1.00, color: "#ef4444" }
    ];

    var html = '';

    // Background track segments
    zones.forEach(function (z) {
      var a1 = startAngle + z.pct0 * totalSweep;
      var a2 = startAngle + z.pct1 * totalSweep;
      html += '<path d="' + arcPath(a1, a2) + '" fill="none" stroke="' + z.color + '" stroke-width="' + trackWidth + '" opacity="0.15" stroke-linecap="butt"/>';
    });

    // Filled arc up to score
    var needlePct = Math.min(1, Math.max(0, score / 100));
    if (needlePct > 0.005) {
      // Draw filled segments up to the score
      zones.forEach(function (z) {
        if (needlePct <= z.pct0) return; // score hasn't reached this zone
        var segStart = z.pct0;
        var segEnd = Math.min(z.pct1, needlePct);
        var a1 = startAngle + segStart * totalSweep;
        var a2 = startAngle + segEnd * totalSweep;
        html += '<path d="' + arcPath(a1, a2) + '" fill="none" stroke="' + z.color + '" stroke-width="' + trackWidth + '" stroke-linecap="butt" opacity="0.85"/>';
      });
    }

    // Tick marks at 0, 25, 50, 75, 100
    var textColor = currentTheme === "dark" ? "#6b7280" : "#9ca3af";
    var ticks = [0, 25, 50, 75, 100];
    ticks.forEach(function (t) {
      var a = startAngle + (t / 100) * totalSweep;
      var inner = polarToCart(a, r - trackWidth / 2 - 3);
      var outer = polarToCart(a, r + trackWidth / 2 + 3);
      html += '<line x1="' + inner.x + '" y1="' + inner.y + '" x2="' + outer.x + '" y2="' + outer.y + '" stroke="' + textColor + '" stroke-width="1" opacity="0.5"/>';
      var labelPos = polarToCart(a, r + trackWidth / 2 + 16);
      html += '<text x="' + labelPos.x + '" y="' + labelPos.y + '" font-size="11" fill="' + textColor + '" font-family="Inter" text-anchor="middle" dominant-baseline="central">' + t + '</text>';
    });

    // Needle
    var needleAngle = startAngle + needlePct * totalSweep;
    var needleLen = r - trackWidth / 2 - 10;
    var needleTip = polarToCart(needleAngle, needleLen);
    html += '<line x1="' + cx + '" y1="' + cy + '" x2="' + needleTip.x + '" y2="' + needleTip.y + '" stroke="' + (currentTheme === "dark" ? "#e5e7eb" : "#374151") + '" stroke-width="2.5" stroke-linecap="round"/>';
    // Center dot
    var dotColor = score > 75 ? "#ef4444" : score > 50 ? "#f97316" : score > 25 ? "#eab308" : "#22c55e";
    html += '<circle cx="' + cx + '" cy="' + cy + '" r="7" fill="' + dotColor + '"/>';
    html += '<circle cx="' + cx + '" cy="' + cy + '" r="3" fill="' + (currentTheme === "dark" ? "#0a0f1a" : "#ffffff") + '"/>';

    svg.innerHTML = html;

    // Update badge
    var badge = document.getElementById("crisisStatusBadge");
    if (badge) {
      if (score > 75) {
        badge.className = "badge badge--critical";
        badge.lastChild.textContent = " CRITICAL";
      } else if (score > 50) {
        badge.className = "badge badge--warning";
        badge.lastChild.textContent = " ELEVATED";
      } else if (score > 25) {
        badge.className = "badge badge--safe";
        badge.lastChild.textContent = " MODERATE";
      } else {
        badge.className = "badge badge--safe";
        badge.lastChild.textContent = " LOW";
      }
    }
  }

  // ============================================================
  // SPARKLINES
  // ============================================================
  function createSparkline(canvasId, data, color) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (charts[canvasId]) { charts[canvasId].destroy(); }
    charts[canvasId] = new Chart(ctx, {
      type: "line",
      data: {
        labels: data.map(function (_, i) { return i; }),
        datasets: [{
          data: data,
          borderColor: color,
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0.4,
          fill: {
            target: "origin",
            above: color + "15"
          }
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: noAxes(),
        elements: { point: { radius: 0 } }
      }
    });
  }

  function initSparklines() {
    const goldData = weeklyHistory.map(function (w) { return w.gold; });
    const silverData = weeklyHistory.map(function (w) { return w.silver; });
    const dxyData = weeklyHistory.map(function (w) { return w.dxy; });
    const m2Data = weeklyHistory.map(function (w) { return w.m2Growth; });
    const debtData = weeklyHistory.map(function (w) { return w.debtToGdp; });
    const yieldData = weeklyHistory.map(function (w) { return w.tenYearYield; });
    const fedData = weeklyHistory.map(function (w) { return w.fedAssets; });

    createSparkline("spark-gold", goldData, "#d4a843");
    createSparkline("spark-silver", silverData, "#9ca3af");
    createSparkline("spark-dxy", dxyData, "#20808D");
    createSparkline("spark-m2", m2Data, "#f59e0b");
    createSparkline("spark-debt", debtData, "#ef4444");
    createSparkline("spark-yield", yieldData, "#a78bfa");
    createSparkline("spark-fed", fedData, "#20808D");
  }

  // ============================================================
  // TREND CHART (Overview)
  // ============================================================
  function initTrendChart() {
    const ctx = document.getElementById("trendChart");
    if (!ctx) return;
    if (charts.trend) { charts.trend.destroy(); }
    const tc = getThemeColors();
    charts.trend = new Chart(ctx, {
      type: "line",
      data: {
        labels: weeklyHistory.map(function (w) { return w.date.slice(5); }),
        datasets: [{
          label: "Crisis Score",
          data: weeklyHistory.map(function (w) { return w.crisisScore; }),
          borderColor: "#f59e0b",
          backgroundColor: "rgba(245,158,11,0.1)",
          borderWidth: 2.5,
          pointRadius: 4,
          pointBackgroundColor: "#f59e0b",
          tension: 0.3,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: tc.tooltipBg,
            titleColor: tc.tooltipText,
            bodyColor: tc.tooltipText,
            borderColor: tc.tooltipBorder,
            borderWidth: 1,
            padding: 8,
            cornerRadius: 6
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: tc.textColor, font: { size: 10 } } },
          y: { min: 50, max: 80, grid: { color: tc.gridColor }, ticks: { color: tc.textColor, font: { family: "JetBrains Mono", size: 10 } } }
        }
      }
    });
  }

  // ============================================================
  // PRECIOUS METALS CHARTS (Tab 3)
  // ============================================================
  function initMetalsCharts() {
    const defs = chartDefaults();
    // Gold price line chart
    var goldCtx = document.getElementById("goldChart");
    if (goldCtx) {
      if (charts.gold) charts.gold.destroy();
      charts.gold = new Chart(goldCtx, {
        type: "line",
        data: {
          labels: ["Jan 14", "Jan 20", "Feb 3", "Feb 17", "Mar 3", "Mar 8"],
          datasets: [{
            label: "Gold (USD)",
            data: [2882, 3100, 3500, 4200, 4800, 5159],
            borderColor: "#d4a843",
            backgroundColor: "rgba(212,168,67,0.1)",
            borderWidth: 2.5,
            pointRadius: 4,
            pointBackgroundColor: "#d4a843",
            tension: 0.3,
            fill: true
          }]
        },
        options: { ...defs, plugins: { ...defs.plugins, legend: { display: false } } }
      });
    }

    // Silver
    var silverCtx = document.getElementById("silverChart");
    if (silverCtx) {
      if (charts.silver) charts.silver.destroy();
      charts.silver = new Chart(silverCtx, {
        type: "line",
        data: {
          labels: ["Jan 14", "Jan 20", "Feb 3", "Feb 17", "Mar 3", "Mar 8"],
          datasets: [{
            label: "Silver (USD)",
            data: [33, 40, 55, 70, 78, 84],
            borderColor: "#9ca3af",
            backgroundColor: "rgba(156,163,175,0.08)",
            borderWidth: 2.5,
            pointRadius: 4,
            pointBackgroundColor: "#9ca3af",
            tension: 0.3,
            fill: true
          }]
        },
        options: { ...defs, plugins: { ...defs.plugins, legend: { display: false } } }
      });
    }

    // Gold/Silver Ratio
    var gsCtx = document.getElementById("gsRatioChart");
    if (gsCtx) {
      if (charts.gsRatio) charts.gsRatio.destroy();
      charts.gsRatio = new Chart(gsCtx, {
        type: "line",
        data: {
          labels: ["Jan 14", "Jan 20", "Feb 3", "Feb 17", "Mar 3", "Mar 8"],
          datasets: [{
            label: "Au/Ag Ratio",
            data: [87.3, 77.5, 63.6, 60.0, 61.5, 61.19],
            borderColor: "#20808D",
            backgroundColor: "rgba(32,128,141,0.08)",
            borderWidth: 2.5,
            pointRadius: 4,
            pointBackgroundColor: "#20808D",
            tension: 0.3,
            fill: true
          }]
        },
        options: { ...defs, plugins: { ...defs.plugins, legend: { display: false } } }
      });
    }

    // Central Bank Gold Purchases
    var cbCtx = document.getElementById("cbGoldChart");
    if (cbCtx) {
      if (charts.cbGold) charts.cbGold.destroy();
      charts.cbGold = new Chart(cbCtx, {
        type: "bar",
        data: {
          labels: ["2022", "2023", "2024", "2025"],
          datasets: [{
            label: "Tonnes",
            data: [1136, 1037, 345, 863],
            backgroundColor: ["#d4a843", "#d4a843cc", "#d4a84399", "#d4a843"],
            borderRadius: 4,
            borderSkipped: false
          }]
        },
        options: {
          ...defs,
          plugins: {
            ...defs.plugins,
            legend: { display: false },
            tooltip: {
              ...defs.plugins.tooltip,
              callbacks: {
                label: function (ctx) { return ctx.parsed.y + " tonnes"; }
              }
            }
          }
        }
      });
    }
  }

  // ============================================================
  // DEBT CHARTS (Tab 4)
  // ============================================================
  function initDebtCharts() {
    var defs = chartDefaults();
    var ctx = document.getElementById("debtGdpChart");
    if (ctx) {
      if (charts.debtGdp) charts.debtGdp.destroy();
      charts.debtGdp = new Chart(ctx, {
        type: "line",
        data: {
          labels: ["2019", "2020", "2021", "2022", "2023", "2024", "Q4 2025", "2026 (Proj)"],
          datasets: [
            {
              label: "Debt-to-GDP %",
              data: [106.1, 127.0, 122.3, 119.7, 120.0, 120.8, 122.3, 126.8],
              borderColor: "#ef4444",
              backgroundColor: "rgba(239,68,68,0.08)",
              borderWidth: 2.5,
              pointRadius: 4,
              pointBackgroundColor: "#ef4444",
              tension: 0.3,
              fill: true
            },
            {
              label: "Post-WWII Peak (119%)",
              data: [119, 119, 119, 119, 119, 119, 119, 119],
              borderColor: "rgba(245,158,11,0.5)",
              borderWidth: 1.5,
              borderDash: [6, 4],
              pointRadius: 0,
              fill: false
            }
          ]
        },
        options: {
          ...defs,
          plugins: {
            ...defs.plugins,
            legend: {
              display: true,
              labels: {
                color: getThemeColors().textColor,
                font: { family: "Inter", size: 11 },
                usePointStyle: true,
                pointStyle: "line"
              }
            }
          }
        }
      });
    }
  }

  // ============================================================
  // MONETARY CHARTS (Tab 5)
  // ============================================================
  function initMonetaryCharts() {
    var defs = chartDefaults();
    var ctx = document.getElementById("m2Chart");
    if (ctx) {
      if (charts.m2) charts.m2.destroy();
      charts.m2 = new Chart(ctx, {
        type: "line",
        data: {
          labels: ["Jan 25", "Mar 25", "May 25", "Jul 25", "Sep 25", "Nov 25", "Jan 26"],
          datasets: [
            {
              label: "M2 YoY %",
              data: [3.9, 3.95, 4.0, 4.05, 4.1, 4.15, 4.28],
              borderColor: "#20808D",
              backgroundColor: "rgba(32,128,141,0.08)",
              borderWidth: 2.5,
              pointRadius: 4,
              pointBackgroundColor: "#20808D",
              tension: 0.3,
              fill: true
            },
            {
              label: "Warning (6.5%)",
              data: [6.5, 6.5, 6.5, 6.5, 6.5, 6.5, 6.5],
              borderColor: "rgba(245,158,11,0.5)",
              borderWidth: 1.5,
              borderDash: [6, 4],
              pointRadius: 0,
              fill: false
            },
            {
              label: "Critical (10%)",
              data: [10, 10, 10, 10, 10, 10, 10],
              borderColor: "rgba(239,68,68,0.4)",
              borderWidth: 1.5,
              borderDash: [6, 4],
              pointRadius: 0,
              fill: false
            }
          ]
        },
        options: {
          ...defs,
          plugins: {
            ...defs.plugins,
            legend: {
              display: true,
              labels: {
                color: getThemeColors().textColor,
                font: { family: "Inter", size: 10 },
                usePointStyle: true,
                pointStyle: "line"
              }
            }
          },
          scales: {
            ...defs.scales,
            y: { ...defs.scales.y, min: 0, max: 12 }
          }
        }
      });
    }
  }

  // ============================================================
  // CAPITAL WARS CHARTS (Tab 6)
  // ============================================================
  function initCapitalWarsCharts() {
    var defs = chartDefaults();
    var ctx = document.getElementById("reserveChart");
    if (ctx) {
      if (charts.reserve) charts.reserve.destroy();
      charts.reserve = new Chart(ctx, {
        type: "line",
        data: {
          labels: ["2000", "2005", "2010", "2015", "2020", "2022", "2024", "2026"],
          datasets: [{
            label: "USD Share %",
            data: [71, 66.5, 62.1, 65.7, 59.0, 58.4, 57.8, 57.0],
            borderColor: "#ef4444",
            backgroundColor: "rgba(239,68,68,0.08)",
            borderWidth: 2.5,
            pointRadius: 4,
            pointBackgroundColor: "#ef4444",
            tension: 0.3,
            fill: true
          }]
        },
        options: {
          ...defs,
          scales: {
            ...defs.scales,
            y: { ...defs.scales.y, min: 50, max: 75 }
          }
        }
      });
    }
  }

  // ============================================================
  // CURRENCY CHARTS (Tab 7)
  // ============================================================
  function initCurrencyCharts() {
    var defs = chartDefaults();

    // DXY
    var dxyCtx = document.getElementById("dxyChart");
    if (dxyCtx) {
      if (charts.dxy) charts.dxy.destroy();
      charts.dxy = new Chart(dxyCtx, {
        type: "line",
        data: {
          labels: ["Jan 14", "Jan 20", "Feb 3", "Feb 17", "Mar 3", "Mar 8"],
          datasets: [{
            label: "DXY",
            data: [104.2, 103.1, 101.5, 99.8, 99.2, 98.86],
            borderColor: "#20808D",
            backgroundColor: "rgba(32,128,141,0.08)",
            borderWidth: 2.5,
            pointRadius: 4,
            pointBackgroundColor: "#20808D",
            tension: 0.3,
            fill: true
          }]
        },
        options: defs
      });
    }

    // USD Share
    var usdCtx = document.getElementById("usdShareChart");
    if (usdCtx) {
      if (charts.usdShare) charts.usdShare.destroy();
      charts.usdShare = new Chart(usdCtx, {
        type: "line",
        data: {
          labels: ["2000", "2005", "2010", "2015", "2020", "2022", "2024", "2026"],
          datasets: [{
            label: "USD %",
            data: [71, 66.5, 62.1, 65.7, 59.0, 58.4, 57.8, 57.0],
            borderColor: "#ef4444",
            backgroundColor: "rgba(239,68,68,0.06)",
            borderWidth: 2.5,
            pointRadius: 4,
            pointBackgroundColor: "#ef4444",
            tension: 0.3,
            fill: true
          }]
        },
        options: {
          ...defs,
          scales: { ...defs.scales, y: { ...defs.scales.y, min: 50, max: 75 } }
        }
      });
    }

    // Yield Curve
    var ycCtx = document.getElementById("yieldCurveChart");
    if (ycCtx) {
      if (charts.yieldCurve) charts.yieldCurve.destroy();
      charts.yieldCurve = new Chart(ycCtx, {
        type: "line",
        data: {
          labels: ["1M", "3M", "1Y", "2Y", "5Y", "10Y", "30Y"],
          datasets: [{
            label: "Current (Mar 5)",
            data: [3.75, 3.70, 3.59, 3.57, 3.72, 4.13, 4.74],
            borderColor: "#20808D",
            backgroundColor: "rgba(32,128,141,0.1)",
            borderWidth: 2.5,
            pointRadius: 5,
            pointBackgroundColor: "#20808D",
            tension: 0.3,
            fill: true
          }, {
            label: "Feb 2 (Prior)",
            data: [4.29, 4.20, 3.90, 3.57, 3.72, 4.29, 4.90],
            borderColor: "rgba(156,163,175,0.5)",
            borderWidth: 1.5,
            borderDash: [5, 3],
            pointRadius: 3,
            pointBackgroundColor: "rgba(156,163,175,0.5)",
            tension: 0.3,
            fill: false
          }]
        },
        options: {
          ...defs,
          plugins: {
            ...defs.plugins,
            legend: {
              display: true,
              labels: {
                color: getThemeColors().textColor,
                font: { family: "Inter", size: 10 },
                usePointStyle: true,
                pointStyle: "circle"
              }
            }
          },
          scales: {
            ...defs.scales,
            y: { ...defs.scales.y, min: 3.0, max: 5.5 }
          }
        }
      });
    }
  }

  // ============================================================
  // PORTFOLIO CHARTS (Tab 8)
  // ============================================================
  function initPortfolioCharts() {
    var tc = getThemeColors();

    // Donut
    var donutCtx = document.getElementById("portfolioDonut");
    if (donutCtx) {
      if (charts.donut) charts.donut.destroy();
      charts.donut = new Chart(donutCtx, {
        type: "doughnut",
        data: {
          labels: ["Pricing Power", "Hard Assets", "Dry Powder", "Other/Growth"],
          datasets: [{
            data: [25.4, 19.2, 33.9, 21.5],
            backgroundColor: ["#20808D", "#d4a843", "#22c55e", "#a78bfa"],
            borderColor: currentTheme === "dark" ? "#243044" : "#ffffff",
            borderWidth: 3,
            hoverOffset: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          cutout: "62%",
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: tc.tooltipBg,
              titleColor: tc.tooltipText,
              bodyColor: tc.tooltipText,
              borderColor: tc.tooltipBorder,
              borderWidth: 1,
              callbacks: {
                label: function (ctx) { return ctx.label + ": " + ctx.parsed + "%"; }
              }
            }
          }
        }
      });
    }

    // Comparison bar chart
    var compCtx = document.getElementById("comparisonChart");
    if (compCtx) {
      if (charts.comparison) charts.comparison.destroy();
      var defs = chartDefaults();
      charts.comparison = new Chart(compCtx, {
        type: "bar",
        data: {
          labels: ["Pricing Power", "Hard Assets", "Dry Powder", "Other/Growth"],
          datasets: [
            {
              label: "Current",
              data: [25.4, 19.2, 33.9, 21.5],
              backgroundColor: ["#20808D", "#d4a843", "#22c55e", "#a78bfa"],
              borderRadius: 4,
              borderSkipped: false
            },
            {
              label: "Dalio Stage 6 Target",
              data: [20, 30, 35, 15],
              backgroundColor: ["rgba(32,128,141,0.3)", "rgba(212,168,67,0.3)", "rgba(34,197,94,0.3)", "rgba(167,139,250,0.3)"],
              borderColor: ["#20808D", "#d4a843", "#22c55e", "#a78bfa"],
              borderWidth: 1.5,
              borderRadius: 4,
              borderSkipped: false
            }
          ]
        },
        options: {
          ...defs,
          plugins: {
            ...defs.plugins,
            legend: {
              display: true,
              labels: {
                color: tc.textColor,
                font: { family: "Inter", size: 11 },
                usePointStyle: true,
                pointStyle: "rect"
              }
            }
          },
          scales: {
            ...defs.scales,
            y: { ...defs.scales.y, max: 40 }
          }
        }
      });
    }
  }

  // ============================================================
  // REBUILD ALL CHARTS (for theme toggle)
  // ============================================================
  function rebuildAllCharts() {
    chartsInitialized = {};
    drawGauge(DATA.crisisScore);
    initTrendChart();
    initSparklines();

    // Re-init charts for active tab
    var activeTab = document.querySelector(".tab-btn.active");
    if (activeTab) {
      initTabCharts(activeTab.dataset.tab);
    }
  }

  // ============================================================
  // RECORD SNAPSHOT
  // ============================================================
  window.recordSnapshot = function () {
    var today = new Date().toISOString().slice(0, 10);
    var lastEntry = weeklyHistory[weeklyHistory.length - 1];
    if (lastEntry && lastEntry.date === today) {
      // Update existing entry
      weeklyHistory[weeklyHistory.length - 1] = {
        date: today,
        crisisScore: DATA.crisisScore,
        gold: DATA.gold.price,
        silver: DATA.silver.price,
        dxy: DATA.dxy.price,
        m2Growth: DATA.m2.yoyPct,
        debtToGdp: DATA.debt.toGdp,
        tenYearYield: DATA.yields["10y"],
        fedAssets: DATA.fedAssets.billions
      };
    } else {
      weeklyHistory.push({
        date: today,
        crisisScore: DATA.crisisScore,
        gold: DATA.gold.price,
        silver: DATA.silver.price,
        dxy: DATA.dxy.price,
        m2Growth: DATA.m2.yoyPct,
        debtToGdp: DATA.debt.toGdp,
        tenYearYield: DATA.yields["10y"],
        fedAssets: DATA.fedAssets.billions
      });
    }
    // Refresh overview charts
    initTrendChart();
    initSparklines();

    // Visual feedback
    var btn = document.querySelector(".btn--primary");
    var origText = btn.querySelector(".btn-text-full");
    if (origText) {
      origText.textContent = "Saved!";
      setTimeout(function () { origText.textContent = "Snapshot"; }, 1500);
    }
  };

  // ============================================================
  // EXPORT CSV
  // ============================================================
  window.exportCSV = function () {
    var headers = ["date", "crisisScore", "gold", "silver", "dxy", "m2Growth", "debtToGdp", "tenYearYield", "fedAssets"];
    var rows = [headers.join(",")];
    weeklyHistory.forEach(function (w) {
      rows.push(headers.map(function (h) { return w[h]; }).join(","));
    });
    var csv = rows.join("\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "dalio-crisis-monitor-history.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // ============================================================
  // INIT
  // ============================================================
  function init() {
    drawGauge(DATA.crisisScore);
    initTrendChart();
    initSparklines();
  }

  // Run on DOM ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
