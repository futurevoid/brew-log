// Reads a post made by the brew log (or one typed by hand in the same shape) back into field values. Pure functions with no page
// access, so tools/test_postparse.js can check them. The page code (ease.js) decides how each value goes into the form.
//
// parse(text) -> {
//   f: {roaster, coffee, origin, process, variety, level, roast (yyyy-mm-dd), method, tool, filter, grinder, grind, water,
//       temp, dose, yield, time, taste, notes}   // only the ones found
//   pours: [[ml, "m:ss duration of this pour", note], ...]   // the post shows the time from the start, so durations are worked out
//   scores: {sw, ac, bd, bt, cl}   // 0-10, only the ones found
//   pyr: {top: [], heart: [], base: []}
//   adj: ["أخشن", ...]
//   count: how many things were recognised
// }
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PostParse = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var FIELDS = {
    "المحمصة": "roaster",
    "المحصول": "coffee",
    "البلد": "origin",
    "المعالجة": "process",
    "السلالة": "variety",
    "درجة التحميص": "level",
    "تاريخ التحميص": "roast",
    "طريقة التحضير": "method",
    "الأداة": "tool",
    "الفلتر": "filter",
    "الطاحونة": "grinder",
    "درجة الطحن": "grind",
    "الماء": "water",
    "الحرارة": "temp",
    "الجرعة": "dose",
    "الناتج": "yield",
    "الوقت الكلي": "time",
    "الطعم": "taste",
    "ملاحظات عامة": "notes",
  };
  var SCORES = { "الحلاوة": "sw", "الحمضية": "ac", "القوام": "bd", "المرارة": "bt", "النظافة": "cl" };
  var TIERS = { "🔺": "top", "🔸": "heart", "🔻": "base" };

  function digits(s) {
    return String(s)
      .replace(/[٠-٩]/g, function (d) {
        return d.charCodeAt(0) - 1632;
      })
      .replace(/[۰-۹]/g, function (d) {
        return d.charCodeAt(0) - 1776;
      })
      .replace(/[٫]/g, ".");
  }
  function num(s) {
    var m = digits(s).match(/\d+(?:\.\d+)?/);
    return m ? m[0] : "";
  }
  function secs(s) {
    var m = digits(s).trim().match(/^(\d+):(\d{2})$/);
    return m ? +m[1] * 60 + +m[2] : null;
  }
  function fmt(n) {
    var m = Math.floor(n / 60),
      r = n % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }
  function date(s) {
    var m = digits(s).match(/^(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4})$/);
    if (!m) return "";
    var d = +m[1],
      mo = +m[2];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return "";
    return m[3] + "-" + (mo < 10 ? "0" : "") + mo + "-" + (d < 10 ? "0" : "") + d;
  }

  function parse(text) {
    var out = { f: {}, pours: [], scores: {}, pyr: { top: [], heart: [], base: [] }, adj: [], count: 0 };
    var lines = String(text || "")
      .replace(/\r/g, "")
      .split("\n");
    var mode = null,
      first = true,
      title = null,
      cum = [];

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i]
        .replace(/[\u200b\u200e\u200f]/g, "").trim();
      if (!line) {
        mode = null;
        continue;
      }
      if (line.indexOf("☕✨") === 0) break; // the footer the app adds
      var wasFirst = first;
      first = false;

      var tm = line.match(/^\[(.+?)\]\s*(.*)$/);
      if (wasFirst && tm) {
        var rest = tm[2].split(/\s+[—–-]\s+/);
        title = { roaster: tm[1].trim(), coffee: (rest[0] || "").trim(), method: (rest[1] || "").trim() };
        continue;
      }
      if (/^الوصفة\s*:?$/.test(line)) {
        mode = "pours";
        continue;
      }
      if (/^هرم التذوق\s*:?$/.test(line)) {
        mode = "pyr";
        continue;
      }
      if (/^وش يحتاج تعديل/.test(line)) {
        mode = "adj";
        continue;
      }

      if (mode === "pours" && /^[-•]/.test(line)) {
        var parts = line.replace(/^[-•]\s*/, "").split(/\s*\|\s*/),
          a = "",
          t = null,
          note = [];
        parts.forEach(function (p) {
          var am = digits(p).match(/^(\d+(?:\.\d+)?)\s*مل$/);
          if (am && a === "") a = am[1];
          else if (secs(p) !== null && t === null) t = secs(p);
          else if (p) note.push(p);
        });
        if (a !== "" || t !== null || note.length) {
          out.pours.push([a, "", note.join(" | ")]);
          cum.push(t);
        }
        continue;
      }
      if (mode === "adj" && /^[-•]/.test(line)) {
        out.adj.push(line.replace(/^[-•]\s*/, "").trim());
        continue;
      }
      if (mode === "pyr") {
        var tier = TIERS[line.slice(0, 2)] || TIERS[line.charAt(0)];
        if (tier) {
          var body = line.replace(/^[^:：]*[:：]\s*/, "");
          body.split("•").forEach(function (n) {
            n = n.trim();
            if (n) out.pyr[tier].push(n);
          });
          continue;
        }
      }

      var m = line.match(/^([^:：]{1,30}?)\s*[:：]\s*(.*)$/);
      if (!m) continue;
      mode = null;
      var key = m[1].trim(),
        v = m[2].trim();
      if (SCORES[key]) {
        var sm = digits(v).match(/^(\d+(?:\.\d+)?)\s*\/\s*10/);
        if (sm && +sm[1] >= 0 && +sm[1] <= 10) out.scores[SCORES[key]] = Math.round(+sm[1]);
        continue;
      }
      var id = FIELDS[key];
      if (!id || !v) continue;
      if (id === "grind") v = v.replace(/\s*\([^()]*µm[^()]*\)\s*$/, "").trim();
      else if (id === "temp" || id === "dose" || id === "yield") v = num(v);
      else if (id === "roast") v = date(v);
      else if (id === "time") v = secs(v) !== null ? fmt(secs(v)) : num(v);
      if (v !== "") out.f[id] = v;
    }

    // the post lists each pour with the time from the start; the form wants how long each pour lasts
    var prev = 0;
    out.pours.forEach(function (p, idx) {
      var c = cum[idx];
      if (c !== null && c > prev) {
        p[1] = fmt(c - prev);
        prev = c;
      }
    });

    // no "المحمصة:" / "المحصول:" lines: the title line has them
    if (title) {
      if (!out.f.roaster && title.roaster) out.f.roaster = title.roaster;
      if (!out.f.coffee && title.coffee) out.f.coffee = title.coffee;
      if (!out.f.method && title.method) out.f.method = title.method;
    }

    out.count =
      Object.keys(out.f).length +
      out.pours.length +
      Object.keys(out.scores).length +
      out.pyr.top.length +
      out.pyr.heart.length +
      out.pyr.base.length +
      out.adj.length;
    return out;
  }

  return { parse: parse };
});
