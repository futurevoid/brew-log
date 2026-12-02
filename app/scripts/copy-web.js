// Copies the site (../brew-log) into ./www for Capacitor, leaving out the server-only api/ folder, and bundles OpenCV.js so the
// grind analyzer works offline from the first launch. On the website the worker loads OpenCV from docs.opencv.org; in the app it
// is pointed at the bundled copy (the same 4.10.0 build the tests use).
var fs = require("fs"), path = require("path");
var src = path.join(__dirname, "..", "..", "brew-log"), dst = path.join(__dirname, "..", "www");
var cv = path.join(__dirname, "..", "node_modules", "@techstark", "opencv-js", "dist", "opencv.js");
var REMOTE = 'var CV_URL="https://docs.opencv.org/4.10.0/opencv.js";';

fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true, filter: function (p) { return path.basename(p) !== "api"; } });
fs.copyFileSync(cv, path.join(dst, "opencv.js"));

var wp = path.join(dst, "grind-worker.js"), w = fs.readFileSync(wp, "utf8");
if (w.indexOf(REMOTE) < 0) throw new Error("grind-worker.js no longer has the CV_URL line this script rewrites");
fs.writeFileSync(wp, w.replace(REMOTE, 'var CV_URL="opencv.js";'));
console.log("copied site and bundled OpenCV to", dst);
