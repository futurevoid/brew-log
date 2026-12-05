// Ease-of-use layer for the brew log. Loaded after script.js and uses its globals ($, render, snap, load, setField, toast, ...).
// script.js calls easeSync() at the end of every render() and the other ease* hooks below; nothing here is needed for the form to
// work, so a failure in this file never stops the page (every hook is wrapped).
(function () {
  "use strict";

  function lsGet(k, d) {
    try {
      var v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  }
  function lsSet(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  }
  function fire(el, type) {
    el.dispatchEvent(new Event(type, { bubbles: true }));
  }
  function num(id) {
    var v = parseFloat($(id).value);
    return isNaN(v) ? 0 : v;
  }
  function setNum(id, v) {
    $(id).value = String(v);
    fire($(id), "input");
  }
  function safe(fn) {
    return function () {
      try {
        return fn.apply(this, arguments);
      } catch (e) {
        if (window.console) console.error(e);
      }
    };
  }

  // ================= قائمة ⋯ =================
  var menuBtn = $("menuBtn"),
    menu = $("menu");
  function menuOpen(open) {
    menu.hidden = !open;
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      var f = menu.querySelector(".menu-i");
      if (f) f.focus();
    }
  }
  menuBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    menuOpen(menu.hidden);
  });
  menu.addEventListener("click", function () {
    setTimeout(function () {
      menuOpen(false);
    }, 0);
  });
  document.addEventListener("click", function (e) {
    if (!menu.hidden && !e.target.closest("#menu")) menuOpen(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !menu.hidden) {
      menuOpen(false);
      menuBtn.focus();
    }
  });
  $("menuCup").addEventListener("click", function () {
    nextCup();
  });

  // ================= حالة الحفظ وبدون إنترنت =================
  var chip = $("saveChip"),
    chipT;
  function offlineNow() {
    return navigator.onLine === false;
  }
  function chipShow() {
    if (offlineNow()) {
      chip.textContent = "📴 بدون إنترنت، وكل شي محفوظ عندك";
      chip.className = "savechip offline";
    } else if (chip.className.indexOf("offline") > -1) {
      chip.className = "savechip";
      chip.textContent = "";
    }
  }
  window.easeSaved = function () {
    if (offlineNow()) return chipShow();
    chip.textContent = "✓ تم الحفظ";
    chip.className = "savechip on";
    clearTimeout(chipT);
    chipT = setTimeout(function () {
      chip.className = "savechip";
    }, 1600);
  };
  window.addEventListener("online", chipShow);
  window.addEventListener("offline", chipShow);
  chipShow();

  // ================= أول مرة =================
  var GUIDE_KEY = "brewlog-guide-v1",
    COPIES_KEY = "brewlog-copies";
  function guideDone() {
    lsSet(GUIDE_KEY, 1);
    $("firstRun").hidden = true;
  }
  if (!lsGet(GUIDE_KEY, 0) && !lsGet(COPIES_KEY, 0)) $("firstRun").hidden = false;
  $("firstRunX").addEventListener("click", guideDone);
  window.easeCopied = function () {
    lsSet(COPIES_KEY, (lsGet(COPIES_KEY, 0) || 0) + 1);
    guideDone();
  };

  // ================= اختيارات بنقرة (بدل القوائم) =================
  var chipSels = [];
  ["origin", "process", "level", "method"].forEach(function (id) {
    var sel = $(id);
    if (!sel) return;
    sel.classList.add("chip-src");
    var box = document.createElement("div");
    box.className = "chipsel";
    box.setAttribute("role", "group");
    [].slice.call(sel.options).forEach(function (o) {
      if (!o.value || o.hidden) return;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "cs" + (o.value === "__o" ? " other" : "");
      b.dataset.v = o.value;
      b.textContent = o.value === "__o" ? "＋ أخرى" : o.textContent.trim();
      b.setAttribute("aria-pressed", "false");
      if (o.value === "__o") b.setAttribute("aria-label", o.textContent.trim());
      box.appendChild(b);
    });
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".cs");
      if (!b) return;
      e.preventDefault();
      sel.value = sel.value === b.dataset.v ? "" : b.dataset.v;
      fire(sel, "change");
      if (sel.value === "__o") {
        var o = $(id + "_o");
        if (o) o.focus();
      }
    });
    sel.parentNode.insertBefore(box, sel.nextSibling);
    chipSels.push([sel, box]);
  });
  var syncChips = safe(function () {
    chipSels.forEach(function (p) {
      [].forEach.call(p[1].children, function (b) {
        b.setAttribute("aria-pressed", b.dataset.v === p[0].value ? "true" : "false");
      });
    });
  });

  // ================= أرقام سريعة وأزرار + و− =================
  function quick(boxId, items, cls, onPick) {
    var box = $(boxId);
    items.forEach(function (it) {
      var b = document.createElement("button");
      b.type = "button";
      b.dataset.v = it[0];
      b.textContent = it[1];
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        onPick(it[0]);
      });
      box.appendChild(b);
    });
  }
  quick("qnDose", [[12, "12"], [15, "15"], [18, "18"], [20, "20"]], "", function (v) {
    setNum("dose", v);
  });
  quick("qnRatio", [[15, "1:15"], [16, "1:16"], [17, "1:17"]], "", function (r) {
    var d = num("dose");
    if (!(d > 0)) {
      toast("اكتب الجرعة أول");
      $("dose").focus();
      return;
    }
    setNum("yield", Math.round(d * r));
  });
  quick("qnTemp", [[88, "88°"], [92, "92°"], [94, "94°"], [96, "96°"], [100, "100°"]], "", function (v) {
    setNum("temp", v);
  });
  var syncQuick = safe(function () {
    var d = num("dose"),
      y = num("yield"),
      t = num("temp");
    [].forEach.call($("qnDose").querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", d === +b.dataset.v ? "true" : "false");
    });
    [].forEach.call($("qnRatio").querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", d > 0 && y > 0 && Math.abs(y / d - +b.dataset.v) < 0.06 ? "true" : "false");
    });
    [].forEach.call($("qnTemp").querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", t === +b.dataset.v ? "true" : "false");
    });
  });

  [["dose", 0.5], ["yield", 5], ["temp", 1]].forEach(function (p) {
    var inp = $(p[0]),
      step = p[1];
    var w = document.createElement("div");
    w.className = "stepper";
    function btn(sign) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = sign > 0 ? "+" : "−";
      b.setAttribute("aria-label", sign > 0 ? "زِد" : "أنقص");
      b.addEventListener("click", function () {
        var cur = parseFloat(inp.value);
        if (isNaN(cur)) cur = parseFloat(inp.placeholder) || 0;
        var nv = Math.max(0, Math.round((cur + sign * step) * 10) / 10);
        setNum(p[0], nv);
      });
      return b;
    }
    inp.parentNode.insertBefore(w, inp);
    w.appendChild(btn(1));
    w.appendChild(inp);
    w.appendChild(btn(-1));
  });

  // ================= آخر اختياراتك =================
  var RECENT_KEY = "brewlog-recent-v1",
    RECENT_IDS = ["method", "grinder", "water", "filter", "tool", "temp"];
  var recent = lsGet(RECENT_KEY, {});
  function recVal(id) {
    var v = $(id).value.trim();
    return v === "__o" ? "" : v;
  }
  function noteRecent(id) {
    var v = recVal(id);
    if (!v) return;
    var a = (recent[id] || []).filter(function (x) {
      return x !== v;
    });
    a.unshift(v);
    recent[id] = a.slice(0, 8);
    lsSet(RECENT_KEY, recent);
  }
  function fillLists() {
    [["dlWater", "water"], ["dlFilter", "filter"], ["dlTool", "tool"]].forEach(function (p) {
      $(p[0]).innerHTML = (recent[p[1]] || [])
        .map(function (v) {
          return '<option value="' + esc(v) + '"></option>';
        })
        .join("");
    });
  }
  var recentGr = document.createElement("div");
  recentGr.className = "recent-gr";
  recentGr.id = "recentGr";
  (function () {
    var combo = document.querySelector(".grinder-combo");
    combo.parentNode.insertBefore(recentGr, combo);
  })();
  var recentSig = "";
  var syncRecents = safe(function () {
    var list = (recent.grinder || []).filter(function (k) {
      return !!grName(k);
    }).slice(0, 3);
    var sig = list.join("|");
    if (sig !== recentSig) {
      recentSig = sig;
      recentGr.innerHTML = list.length
        ? '<span class="qn-l">آخر طواحينك</span>' +
          list
            .map(function (k) {
              return '<button type="button" class="rg" data-k="' + esc(k) + '" aria-pressed="false">' + esc(grName(k)) + "</button>";
            })
            .join("")
        : "";
    }
    [].forEach.call(recentGr.querySelectorAll(".rg"), function (b) {
      b.setAttribute("aria-pressed", b.dataset.k === $("grinder").value ? "true" : "false");
    });
  });
  recentGr.addEventListener("click", function (e) {
    var b = e.target.closest(".rg");
    if (!b) return;
    $("gq").value = "";
    buildGrinders("");
    $("grinder").value = b.dataset.k;
    fire($("grinder"), "change");
  });
  document.addEventListener("change", function (e) {
    if (RECENT_IDS.indexOf(e.target.id) > -1) {
      noteRecent(e.target.id);
      fillLists();
      syncRecents();
    }
  });
  // a fresh form starts with what you used last time (nothing is overwritten when anything is already filled in)
  (function () {
    var any = ["roaster", "coffee", "method", "grinder", "grind", "water", "temp", "dose", "yield", "time", "tool", "filter"].some(function (id) {
      return !!$(id).value.trim();
    });
    if (any) return;
    var did = false;
    RECENT_IDS.forEach(function (id) {
      var v = (recent[id] || [])[0];
      if (!v) return;
      if (id === "grinder") {
        $("gq").value = "";
        buildGrinders("");
      }
      setField(id, v);
      did = true;
    });
    if (did) render();
  })();
  fillLists();

  // ================= تنبيهات لطيفة =================
  var WARN_IDS = ["dose", "yield", "temp", "time"];
  var syncWarns = safe(function () {
    var w = [],
      bad = {};
    var d = num("dose"),
      y = num("yield"),
      t = $("temp").value.trim(),
      tm = $("time").value.trim();
    if (d > 0 && y > 0) {
      var r = y / d;
      if (r < 8 || r > 25) {
        w.push("النسبة 1:" + r.toFixed(1) + " مو معتادة (المعتاد من 1:14 إلى 1:18). تأكد من الجرعة والناتج.");
        bad.dose = bad.yield = 1;
      }
    }
    if (d > 0 && (d < 5 || d > 60)) {
      w.push("الجرعة " + d + " غ غريبة (المعتاد من 10 إلى 40 غ).");
      bad.dose = 1;
    }
    if (t !== "" && (+t < 60 || +t > 100)) {
      w.push("الحرارة " + t + "° خارج المعقول (من 60 إلى 100).");
      bad.temp = 1;
    }
    if (tm !== "" && parseT(tm) === null) {
      w.push("الوقت الكلي اكتبه مثل 2:50 (دقيقة:ثانية).");
      bad.time = 1;
    }
    $("warns").innerHTML = w
      .map(function (m) {
        return '<div class="warnline">⚠️ ' + esc(m) + "</div>";
      })
      .join("");
    WARN_IDS.forEach(function (id) {
      $(id).classList.toggle("soft-invalid", !!bad[id]);
    });
  });

  // ================= المعاينة: التقدّم وجاهزية النسخ =================
  $("out").placeholder =
    "مثال على البوست (يتبدّل ببوستك وأنت تكتب):\n\nالمحمصة: DAK\nالمحصول: Surf Jam\nطريقة التحضير: V60\nدرجة الطحن: 3.0 (≈600 µm)\nالجرعة: 15 غ\nالناتج: 250 غ\nالنسبة: 1:16.7\n\nالوصفة:\n- 50 مل | 0:45 | تفتيح\n- 100 مل | 1:20";
  var syncProgress = safe(function () {
    var anyScore = scores.some(function (s) {
      return $(s[1]).dataset.touched === "1";
    });
    var pourAmt = [].slice.call(document.querySelectorAll(".pour .a")).some(function (a) {
      return +a.value > 0;
    });
    var checks = [
      !!val("coffee"),
      !!val("method"),
      !!val("grinder"),
      !!val("grind"),
      num("dose") > 0,
      num("yield") > 0,
      !!val("time"),
      pourAmt,
      !!(val("taste") || anyScore || pyrState.top.length || pyrState.heart.length || pyrState.base.length),
    ];
    var n = checks.filter(Boolean).length;
    $("progBar").style.width = Math.round((n / checks.length) * 100) + "%";
    $("progTxt").textContent = n === checks.length ? "كل الأساسيات جاهزة ✓" : n + " من " + checks.length + " حقول أساسية";
    $("prog").classList.toggle("full", n === checks.length);

    var titleOk = !!titleText();
    var brewOk = !!(val("method") || val("grinder") || val("grind") || num("dose") > 0 || num("yield") > 0);
    var ready = titleOk && brewOk;
    ["copyAll", "mbCopy"].forEach(function (id) {
      if (!$(id)) return;
      $(id).classList.toggle("ready", ready);
      $(id).classList.toggle("not-ready", !ready);
    });
    var sub = $("mbSub");
    if (sub) {
      if (ready) {
        sub.textContent = "جاهز للنسخ ✓";
        sub.className = "ok";
      } else {
        sub.textContent = !titleOk ? "اكتب المحصول أول" : "أضف إعدادات التحضير";
        sub.className = "";
      }
    }
  });

  // ================= تقييم سريع للطعم =================
  var PRESETS = {
    great: { sw: 8, ac: 7, bd: 7, bt: 2, cl: 8, name: "ممتاز" },
    sour: { sw: 3, ac: 9, bd: 4, bt: 2, cl: 5, name: "حامض" },
    bitter: { sw: 3, ac: 2, bd: 6, bt: 9, cl: 4, name: "مرّ" },
    weak: { sw: 4, ac: 4, bd: 2, bt: 3, cl: 5, name: "مائي" },
  };
  $("tasteQuick").addEventListener("click", function (e) {
    var b = e.target.closest(".chip-b");
    if (!b) return;
    var p = PRESETS[b.dataset.p];
    if (!p) return;
    var before = snap();
    scores.forEach(function (s) {
      $(s[1]).value = p[s[1]];
      $(s[1]).dataset.touched = "1";
    });
    render();
    b.classList.add("flash");
    setTimeout(function () {
      b.classList.remove("flash");
    }, 700);
    toast(
      "تعبّت التقييمات على «" + p.name + "». حرّك أي سلايدر تبي تعدّله",
      [
        "تراجع",
        function () {
          load(before);
          render();
        },
      ],
      5000,
    );
  });

  // ================= اقتراح التعديل =================
  var adjBox = $("adjSuggest"),
    adjWanted = [];
  var syncAdj = safe(function () {
    function v(id) {
      return $(id).dataset.touched === "1" ? +$(id).value : null;
    }
    var sw = v("sw"),
      ac = v("ac"),
      bd = v("bd"),
      bt = v("bt"),
      cl = v("cl");
    var touched = [sw, ac, bd, bt, cl].filter(function (x) {
      return x !== null;
    }).length;
    var add = [],
      why = [];
    if (ac !== null && bt !== null && ac >= 7 && bt >= 7) {
      add.push("صب أهدأ");
      why.push("حمضية ومرارة مع بعض (استخلاص غير متساوي)");
    } else if (bt !== null && bt >= 7 && (ac === null || ac <= 6)) {
      add.push("أخشن");
      if (bt >= 9) add.push("حرارة أقل");
      why.push("المرارة عالية");
    } else if (ac !== null && ac >= 7 && (bt === null || bt <= 5)) {
      add.push("أنعم");
      if (sw !== null && sw <= 4) add.push("حرارة أعلى");
      why.push("الحمضية عالية");
    }
    if (bd !== null && bd <= 3) {
      add.push("ريشيو أقصر");
      why.push("القوام خفيف");
    }
    if (cl !== null && cl <= 4 && add.indexOf("أخشن") < 0 && add.indexOf("صب أهدأ") < 0) {
      add.push("صب أهدأ");
      why.push("الكوب مو نظيف");
    }
    var checked = [].slice.call(document.querySelectorAll("#adj input:checked")).map(function (c) {
      return c.value;
    });
    var left = add.filter(function (a) {
      return checked.indexOf(a) < 0;
    });
    adjWanted = left;
    adjBox.classList.remove("great");
    if (left.length) {
      adjBox.hidden = false;
      adjBox.innerHTML =
        '<span class="as-t">💡 اقتراح: <b>' +
        left.map(esc).join("، ") +
        "</b> <span class=\"hint\">(" +
        esc(why.join("، ")) +
        ')</span></span><button type="button" class="btn p" data-apply="1">طبّق</button>';
    } else if (!add.length && touched >= 3 && sw !== null && sw >= 8 && (bt === null || bt <= 4) && !checked.length) {
      adjBox.hidden = false;
      adjBox.classList.add("great");
      adjBox.innerHTML = '<span class="as-t">الكوب ممتاز 🎉 لا تغيّر شي، وسجّل الوصفة كما هي.</span>';
    } else {
      adjBox.hidden = true;
      adjBox.innerHTML = "";
    }
  });
  adjBox.addEventListener("click", function (e) {
    if (!e.target.closest("[data-apply]")) return;
    var want = adjWanted.slice();
    [].forEach.call(document.querySelectorAll("#adj input"), function (c) {
      if (want.indexOf(c.value) > -1) c.checked = true;
    });
    render();
    toast("انحطّ التعديل: " + want.join("، "));
  });

  // ================= اقتراح الصبّات =================
  var PAT_KEY = "brewlog-pourpat-v1",
    patterns = lsGet(PAT_KEY, {}),
    psBox = $("pourSuggest"),
    psDismissed = "",
    psPlan = null;
  function methodKey(m, mo) {
    return m === "__o" ? mo || "" : m || "";
  }
  window.easePourPattern = function (s) {
    try {
      // a copied brew also counts as "used": its equipment goes to the front of the recent lists
      RECENT_IDS.forEach(function (id) {
        var v = String(s[id] || "").trim();
        if (!v || v === "__o") return;
        recent[id] = [v].concat((recent[id] || []).filter(function (x) {
          return x !== v;
        })).slice(0, 8);
      });
      lsSet(RECENT_KEY, recent);
      fillLists();
      syncRecents();
      var k = methodKey(s.method, s.method_o);
      var rows = (s.p || []).filter(function (r) {
        return +r[0] > 0;
      });
      if (!k || !rows.length) return;
      patterns[k] = rows;
      lsSet(PAT_KEY, patterns);
    } catch (e) {}
  };
  function scaleRows(rows, target) {
    var total = rows.reduce(function (s, r) {
      return s + (+r[0] || 0);
    }, 0);
    var out = rows.map(function (r) {
      return [r[0], r[1], r[2]];
    });
    if (!total || !target) return out;
    var f = target / total,
      sum = 0,
      last = -1;
    out.forEach(function (r, i) {
      if (+r[0] > 0) {
        r[0] = String(Math.max(5, Math.round((+r[0] * f) / 5) * 5));
        sum += +r[0];
        last = i;
      }
    });
    if (last > -1 && +out[last][0] + (target - sum) > 0) out[last][0] = String(+out[last][0] + (target - sum));
    return out;
  }
  var syncPours = safe(function () {
    var blank = [].slice.call(document.querySelectorAll(".pour")).every(function (d) {
      return !d.querySelector(".a").value.trim() && !d.querySelector(".t").value.trim() && !d.querySelector(".nt input").value.trim();
    });
    var m = methodKey($("method").value, $("method_o").value.trim()),
      d = num("dose"),
      y = num("yield"),
      ratio = num("planRatio");
    var target = y > 0 ? Math.round(y) : d > 0 && ratio >= 8 && ratio <= 25 ? Math.round(d * ratio) : 0;
    psPlan = null;
    if (!blank || !m || !(d > 0) || (brewTimer && brewTimer.isRunning())) {
      psBox.hidden = true;
      return;
    }
    var sig = m + "|" + d + "|" + target;
    if (sig === psDismissed) {
      psBox.hidden = true;
      return;
    }
    var rows, label;
    if (patterns[m]) {
      rows = scaleRows(patterns[m], target);
      label = "عبّ صبّاتك المعتادة لـ " + m;
    } else if (target > 0) {
      var parts = Recipes.equal(target, 3);
      rows = parts.map(function (a) {
        return [String(a), "0:30", ""];
      });
      label = "وزّع الماء على 3 صبّات";
    } else {
      psBox.hidden = true;
      return;
    }
    var tot = rows.reduce(function (s, r) {
      return s + (+r[0] || 0);
    }, 0);
    psPlan = { rows: rows, sig: sig };
    psBox.hidden = false;
    psBox.innerHTML =
      '<span class="ps-t">☕ ' +
      esc(label) +
      "؟ <span class=\"hint\">(" +
      rows.length +
      " صبّات، " +
      tot +
      ' مل. تقدر تعدّلها بعدين)</span></span><button type="button" class="btn p" data-go="1">عبّ</button><button type="button" class="btn" data-no="1">لا</button>';
  });
  psBox.addEventListener("click", function (e) {
    if (!psPlan) return;
    if (e.target.closest("[data-no]")) {
      psDismissed = psPlan.sig;
      psBox.hidden = true;
      return;
    }
    if (!e.target.closest("[data-go]")) return;
    var before = snap(),
      rows = psPlan.rows;
    $("pours").innerHTML = "";
    rows.forEach(function (r) {
      addPour(r);
    });
    render();
    toast(
      "تعبّت الصبّات",
      [
        "تراجع",
        function () {
          load(before);
          render();
        },
      ],
      6000,
    );
  });

  // ================= تصغير التايمر =================
  (function () {
    var host = document.querySelector(".timer-sub-actions");
    if (!host) return;
    var b = document.createElement("button");
    b.type = "button";
    b.id = "timerMin";
    b.className = "btn timer-mini timer-min";
    b.textContent = "▾ تصغير";
    b.addEventListener("click", function () {
      var c = document.body.classList.toggle("timer-compact");
      b.textContent = c ? "⛶ ملء الشاشة" : "▾ تصغير";
    });
    host.insertBefore(b, host.firstChild);
  })();
  var syncTimer = safe(function () {
    if (!document.body.classList.contains("timer-running")) {
      document.body.classList.remove("timer-compact");
      var b = $("timerMin");
      if (b) b.textContent = "▾ تصغير";
    }
  });

  // ================= الصق وصفة =================
  var pm = $("pasteModal"),
    pin = $("pasteIn"),
    parsed = null;
  function pasteOpen(open) {
    pm.hidden = !open;
    if (open) {
      pin.value = "";
      parsed = null;
      $("pasteInfo").textContent = "";
      $("pasteGo").disabled = true;
      $("pasteFromClip").hidden = !(navigator.clipboard && navigator.clipboard.readText);
      setTimeout(function () {
        pin.focus();
      }, 30);
    }
  }
  $("menuPaste").addEventListener("click", function () {
    pasteOpen(true);
  });
  $("pasteCancel").addEventListener("click", function () {
    pasteOpen(false);
  });
  pm.addEventListener("click", function (e) {
    if (e.target === pm) pasteOpen(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !pm.hidden) pasteOpen(false);
  });
  function pasteRead() {
    parsed = PostParse.parse(pin.value);
    var n = parsed.count;
    $("pasteGo").disabled = n === 0;
    $("pasteInfo").textContent = pin.value.trim() ? (n ? "تعرّفت على " + n + " معلومة ✓" : "ما تعرّفت على وصفة في هذا النص") : "";
  }
  pin.addEventListener("input", pasteRead);
  $("pasteFromClip").addEventListener("click", function () {
    navigator.clipboard
      .readText()
      .then(function (t) {
        pin.value = t;
        pasteRead();
      })
      .catch(function () {
        toast("ما قدرت أقرأ الحافظة، الصق النص يدوي");
      });
  });
  function matchOpt(sel, text) {
    var t = String(text).trim().toLowerCase(),
      hit = null;
    [].slice.call(sel.options).forEach(function (o) {
      if (!o.value || o.value === "__o") return;
      var x = o.textContent.trim().toLowerCase();
      if (!hit && x === t) hit = o.value;
    });
    if (hit) return hit;
    [].slice.call(sel.options).forEach(function (o) {
      if (!o.value || o.value === "__o" || hit) return;
      var x = o.textContent.trim().toLowerCase();
      if (x.indexOf(t) === 0 || t.indexOf(x) === 0) hit = o.value;
    });
    return hit;
  }
  function matchGrinder(text) {
    var t = String(text).trim().toLowerCase(),
      hit = null;
    var keys = [].slice.call($("grinder").options).map(function (o) {
      return o.value;
    });
    keys.forEach(function (k) {
      if (!k || k === "__o" || hit) return;
      if (grName(k).toLowerCase() === t) hit = k;
    });
    return hit;
  }
  function pasteApply() {
    if (!parsed || !parsed.count) return;
    if (brewTimer && brewTimer.isRunning()) {
      toast("أوقف التايمر أول");
      return;
    }
    var before = snap(),
      f = parsed.f;
    clearForm();
    ["roaster", "coffee", "tool", "filter", "water", "temp", "dose", "yield", "time", "taste", "notes", "grind", "roast", "variety"].forEach(function (id) {
      if (f[id] !== undefined) setField(id, f[id]);
    });
    ["origin", "process", "level", "method"].forEach(function (id) {
      if (f[id] === undefined) return;
      var hit = matchOpt($(id), f[id]);
      if (hit) $(id).value = hit;
      else if ($(id + "_o")) {
        $(id).value = "__o";
        $(id + "_o").value = f[id];
      }
    });
    if (f.grinder !== undefined) {
      $("gq").value = "";
      buildGrinders("");
      var k = matchGrinder(f.grinder);
      if (k) $("grinder").value = k;
      else {
        $("grinder").value = "__o";
        $("grinder_o").value = f.grinder;
      }
    }
    if (parsed.pours.length) {
      $("pours").innerHTML = "";
      parsed.pours.forEach(function (r) {
        addPour(r);
      });
    }
    scores.forEach(function (s) {
      if (parsed.scores[s[1]] !== undefined) {
        $(s[1]).value = parsed.scores[s[1]];
        $(s[1]).dataset.touched = "1";
      }
    });
    pyrState = { top: parsed.pyr.top.slice(), heart: parsed.pyr.heart.slice(), base: parsed.pyr.base.slice() };
    [].forEach.call(document.querySelectorAll("#adj input"), function (c) {
      c.checked = parsed.adj.indexOf(c.value) > -1;
    });
    var n = parsed.count;
    pasteOpen(false);
    render();
    fitNotes();
    if (window.innerWidth <= 860) mobileAcc.openIdx(0, true);
    toast(
      "تعبّت الحقول من الوصفة (" + n + " معلومة)",
      [
        "تراجع",
        function () {
          load(before);
          render();
        },
      ],
      7000,
    );
  }
  $("pasteGo").addEventListener("click", pasteApply);

  // ================= المزامنة مع كل render() =================
  window.easeSync = function () {
    syncChips();
    syncQuick();
    syncRecents();
    syncWarns();
    syncProgress();
    syncAdj();
    syncPours();
    syncTimer();
  };
  easeSync();
})();
