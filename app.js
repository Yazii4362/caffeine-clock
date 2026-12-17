/* 카페인시계 · 잔여 카페인 + 수면 사이클 */
(function () {
  "use strict";

  var state = { counts: {}, half: 5, now: new Date() };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function hhmmToMin(v) {
    var p = String(v || "00:00").split(":").map(Number);
    return p[0] * 60 + p[1];
  }
  function minToHHMM(m) {
    m = ((Math.round(m) % 1440) + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  }
  function ampm(m) {
    m = ((Math.round(m) % 1440) + 1440) % 1440;
    var h = Math.floor(m / 60), mm = m % 60;
    return (h < 12 ? "오전 " : "오후 ") + (h % 12 === 0 ? 12 : h % 12) + ":" + String(mm).padStart(2, "0");
  }
  function todayLabel() {
    var d = new Date();
    return d.getFullYear() + ". " + (d.getMonth() + 1) + ". " + d.getDate() + ".";
  }
  function chipList() { return $$("#drinkChips .chip"); }
  function total() {
    return chipList().reduce(function (s, b) {
      var i = b.getAttribute("data-idx");
      return s + parseInt(b.getAttribute("data-mg"), 10) * (state.counts[i] || 0);
    }, 0);
  }
  function cups() {
    return Object.keys(state.counts).reduce(function (s, k) { return s + state.counts[k]; }, 0);
  }
  function remaining(amount, elapsedH, half) {
    if (elapsedH <= 0) return amount;
    return amount * Math.pow(0.5, elapsedH / half);
  }

  function render() {
    var amount = total();
    var c = cups();
    $("#sumLabel").textContent = "(" + c + "잔 · " + amount + "mg)";
    chipList().forEach(function (b) {
      var cnt = state.counts[b.getAttribute("data-idx")] || 0;
      b.setAttribute("aria-pressed", String(cnt > 0));
      var base = b.getAttribute("data-name");
      b.innerHTML = '<span class="chip__emoji">' + b.getAttribute("data-emoji") + "</span>" +
        base + (cnt > 0 ? " " + cnt : "");
    });

    var drinkMin = hhmmToMin($("#drinkTime").value);
    var nowMin = state.now.getHours() * 60 + state.now.getMinutes();
    var elapsedH = (nowMin - drinkMin) / 60;
    if (elapsedH < 0) elapsedH += 24; // 어제 마신 것으로 간주
    var left = remaining(amount, elapsedH, state.half);

    $("#resPill").className = left > 50 ? "pill pill--rx-warn" : "pill pill--rx";
    $("#resPill").textContent = Math.round(left) + " mg";

    // 구간별 잔여량 (마신 후 0~12시간)
    var bars = [], labels = [];
    for (var i = 0; i <= 12; i++) {
      var v = remaining(amount, i, state.half);
      bars.push(v);
      labels.push(i % 2 === 0 ? i + "h" : "");
    }
    var max = Math.max(amount, 1);
    var chart =
      '<div class="chart"><div class="chart__bars">' +
      bars.map(function (v) {
        return '<div class="chart__col"><div class="chart__bar' + (v === amount ? " chart__bar--now" : "") + '" style="height:' + Math.max(2, (v / max) * 100) + '%"></div></div>';
      }).join("") +
      '</div><div class="chart__labels">' + labels.map(function (l) { return "<span>" + l + "</span>"; }).join("") + "</div></div>";

    // 50mg / 25mg 도달 시각
    function timeTo(threshold) {
      if (amount <= threshold) return { h: 0, t: drinkMin };
      var h = state.half * (Math.log(amount / threshold) / Math.log(2));
      return { h: h, t: drinkMin + h * 60 };
    }
    var t50 = timeTo(50);
    var t25 = timeTo(25);

    var bedMin = hhmmToMin($("#bedTime").value);
    var cycles = [4, 5, 6].map(function (n) {
      return { n: n, wake: bedMin + 15 + n * 90 };
    });

    var advise;
    if (left <= 25) advise = "지금은 수면에 거의 영향이 없는 수준입니다.";
    else if (left <= 50) advise = "잠들기에는 무리 없는 수준이지만, 민감하다면 조금 더 기다리세요.";
    else advise = "지금 잠들면 잠드는 시간이 길어지고 깊은 잠이 줄 수 있습니다. " + ampm(t50.t) + " 이후가 좋습니다.";

    $("#resTitle").textContent = "지금 남은 카페인";
    $("#resMeta").textContent = "발행 " + todayLabel() + " · " + c + "잔 · " + amount + "mg";
    $("#resBody").innerHTML =
      '<div class="result__big">' + Math.round(left) + "<small>mg</small></div>" +
      '<p class="result__sub">' + advise + "</p>" +
      '<ul class="kv">' +
        '<li><span class="k">총 섭취량</span><span class="v">' + amount + " mg <em>" + c + "잔</em></span></li>" +
        '<li><span class="k">하루 권장(400mg) 대비</span><span class="v">' + Math.round((amount / 400) * 100) + " %</span></li>" +
        '<li><span class="k">50mg 이하 도달</span><span class="v">' + (t50.h ? ampm(t50.t) : "이미 낮음") + (t50.h ? " <em>+" + Math.round(t50.h) + "시간</em>" : "") + "</span></li>" +
        '<li><span class="k">25mg 이하 도달</span><span class="v">' + (t25.h ? ampm(t25.t) : "이미 낮음") + (t25.h ? " <em>+" + Math.round(t25.h) + "시간</em>" : "") + "</span></li>" +
      "</ul>" +
      chart +
      '<div class="divider" style="margin:20px 0 10px"></div>' +
      '<h3 style="font-size:13px;font-weight:850;margin:0 0 6px;color:#15803D">90분 수면 주기 · 기상 후보</h3>' +
      '<ul class="rows">' +
        cycles.map(function (cy) {
          return '<li><span class="rows__label"><i>' + cy.n + "</i>" + cy.n * 90 / 60 + "시간 수면</span>" +
            '<span class="rows__value">' + ampm(cy.wake) + "<em>" + minToHHMM(cy.wake) + "</em></span></li>";
        }).join("") +
      "</ul>";

    var doItems = [];
    if (left > 50) {
      doItems.push("<li>지금은 <b>" + Math.round(left) + "mg</b> — 잠들기 전 <em>" + ampm(t50.t) + "</em>까지 기다리세요</li>");
    } else {
      doItems.push("<li>지금 <b>" + Math.round(left) + "mg</b> — 수면에 거의 영향이 없는 수준입니다</li>");
    }
    doItems.push("<li>오늘 총 <b>" + amount + "mg</b>, 하루 권장 400mg의 <em>" + Math.round((amount / 400) * 100) + "%</em></li>");
    doItems.push("<li>기상은 5주기 <em>" + minToHHMM(cycles[1].wake) + "</em>로 알람을 맞춰 보세요</li>");
    doItems.push("<li>내일 마지막 커피는 <b>" + ampm(bedMin - 10 * 60) + "</b> 전으로 정해 두세요</li>");
    $("#resDo").innerHTML = doItems.join("");

    $("#resNote").innerHTML = "<b>계산 기준</b> — 잠드는 데 걸리는 15분을 더해 기상 후보를 계산했습니다. 반감기가 " + state.half +
      "시간일 때, 마신 뒤 " + (amount ? Math.round(t50.h) : 0) + "시간이 지나야 50mg 아래로 내려갑니다.";

    $("#resFoot").innerHTML = "마신 시각 " + $("#drinkTime").value + " · 반감기 " + state.half + "시간 · 평균 성인 기준<br>카페인 대사는 유전·복용약·임신·흡연에 따라 크게 달라집니다. 참고용으로만 사용하세요.";

  }

  function init() {
    state.now = new Date();
    // 기본값: 현재 시각에서 3시간 전에 마신 것으로 설정
    var d = new Date(state.now.getTime() - 3 * 3600 * 1000);
    $("#drinkTime").value = minToHHMM(d.getHours() * 60 + d.getMinutes());

    chipList().forEach(function (b, i) {
      b.setAttribute("data-idx", String(i));
      b.setAttribute("data-emoji", b.querySelector(".chip__emoji").textContent);
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-idx");
        var on = b.getAttribute("aria-pressed") === "true";
        state.counts[k] = on ? 0 : (state.counts[k] || 0) + 1;
        render();
      });
    });
    $$("#halfSeg button").forEach(function (b) {
      b.addEventListener("click", function () {
        state.half = parseInt(b.getAttribute("data-h"), 10);
        $$("#halfSeg button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        render();
      });
    });
    $("#drinkTime").addEventListener("change", render);
    $("#bedTime").addEventListener("change", render);
    $("#resetBtn").addEventListener("click", function () {
      state.counts = {};
      render();
    });
    $("#cafForm").addEventListener("submit", function (e) {
      e.preventDefault();
      state.now = new Date();
      render();
      $("#result").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // 아메리카노 1잔 기본 예시 (첫 번째 칩)
    state.counts["0"] = 1;
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
