// Copies the site (../brew-log) into ./www for Capacitor, leaving out the server-only api/ folder.
var fs = require("fs"), path = require("path");
var src = path.join(__dirname, "..", "..", "brew-log"), dst = path.join(__dirname, "..", "www");
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true, filter: function (p) { return path.basename(p) !== "api"; } });
console.log("copied site to", dst);
