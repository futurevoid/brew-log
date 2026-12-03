// Page-switch animation direction, tab behaviour and the launch animation. Loaded (not deferred) in the <head> of both pages,
// so the listeners are in place before the first paint.
(function () {
  "use strict";
  var root = document.documentElement;
  var ORDER = { "": 0, "index.html": 0, "grind.html": 1 }; // brew log first, converter second
  var inApp = !!(window.Capacitor || window.androidBridge);
  var standalone = false;
  try { standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) {}
  var reduced = false;
  try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  function pageIndex(url) {
    try {
      var name = new URL(url, location.href).pathname.split("/").pop();
      return Object.prototype.hasOwnProperty.call(ORDER, name) ? ORDER[name] : null;
    } catch (e) { return null; }
  }
  function direction(fromUrl, toUrl) {
    var a = pageIndex(fromUrl), b = pageIndex(toUrl);
    if (a === null || b === null || a === b) return null;
    return b > a ? "to-grind" : "to-log";
  }

  // The direction is added to the view transition on both sides (old page on leave, new page on arrival).
  window.addEventListener("pageswap", function (e) {
    if (!e.viewTransition || !e.activation || !e.activation.from || !e.activation.entry) return;
    var d = direction(e.activation.from.url, e.activation.entry.url);
    if (d) e.viewTransition.types.add(d);
  });
  window.addEventListener("pagereveal", function (e) {
    var act = window.navigation && window.navigation.activation;
    if (!e.viewTransition || !act || !act.from) return;
    var d = direction(act.from.url, location.href);
    if (d) e.viewTransition.types.add(d);
  });

  // The two pages are tabs: tapping the current one does nothing (no reload flash), and in the installed app a tab switch
  // replaces the page instead of piling up history, so the Android Back button leaves the app from either tab.
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest(".appsw a") : null;
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (a.getAttribute("aria-current") === "page") { e.preventDefault(); return; }
    if (inApp || standalone) { e.preventDefault(); location.replace(a.href); }
  });

  // Launch animation: only inside the installed app (the Android app or the iPhone home-screen app), once per launch, on the brew log page (the app's start page).
  var splashDone = false;
  try { splashDone = !!sessionStorage.getItem("brewlog-splash"); } catch (e) {}
  if ((inApp || standalone) && !reduced && !splashDone && pageIndex(location.href) === 0) {
    root.classList.add("splash-on");
    try { sessionStorage.setItem("brewlog-splash", "1"); } catch (e) {}
    document.addEventListener("DOMContentLoaded", function () {
      var s = document.getElementById("splash");
      if (!s) { root.classList.remove("splash-on"); return; }
      function done() { root.classList.remove("splash-on"); if (s.parentNode) s.parentNode.removeChild(s); }
      s.addEventListener("animationend", function (ev) { if (ev.target === s && ev.animationName === "sp-out") done(); });
      s.addEventListener("click", function () { s.classList.add("sp-skip"); }); // tap to skip
      setTimeout(done, 4000); // safety net
    });
  }
})();
