// node tools/test_postparse.js : checks brew-log/postparse.js (reading a post back into field values)
var path=require("path"),P=require(path.join(__dirname,"..","brew-log","postparse.js")),fails=0;
function check(name,ok,info){console.log((ok?"PASS ":"FAIL ")+name+(info?"  "+info:""));if(!ok)fails++}
function eq(a,b){return JSON.stringify(a)===JSON.stringify(b)}

var post=["المحمصة: DAK","المحصول: Surf Jam","البلد: إثيوبيا","المعالجة: مجفف","السلالة: Heirloom، Gesha","درجة التحميص: فاتح","تاريخ التحميص: 05/11/2026","",
"طريقة التحضير: V60","الأداة: V60 02 زجاج","الفلتر: Sibarist","الطاحونة: 1Zpresso K-Ultra","درجة الطحن: 3.0 (≈600 µm)","الماء: Volvic","الحرارة: 93°","الجرعة: 15 غ","الناتج: 250 غ","النسبة: 1:16.7","الوقت الكلي: 2:50","",
"الوصفة:","- 50 مل | 0:45 | تفتيح","- 100 مل | 1:20","- 100 مل | 2:50 | تحريك خفيف","",
"الطعم: حلاوة جميلة: وفيه مرارة شوي","","هرم التذوق:","🔺 الافتتاحية: ياسمين • خوخ","🔸 العمق: عسل","🔻 القاعدة: كاكاو • مكسرات","✨ طابع الكوب: عطري وفاكهي مشرق 🌸",
"الحلاوة: 8/10","الحمضية: 3/10","","ملاحظات عامة: يحتاج اخشن شوي","","وش يحتاج تعديل؟","- أخشن","- حرارة أقل","","☕✨ **عجبك؟ سوّ سجلك بنفسك!**","👉 <https://h2beanbook.vercel.app>"].join("\n");
var r=P.parse(post);
check("coffee lines",r.f.roaster==="DAK"&&r.f.coffee==="Surf Jam"&&r.f.origin==="إثيوبيا"&&r.f.process==="مجفف"&&r.f.level==="فاتح",JSON.stringify(r.f));
check("variety list stays as one value",r.f.variety==="Heirloom، Gesha");
check("roast date becomes yyyy-mm-dd",r.f.roast==="2026-11-05",r.f.roast);
check("brew lines",r.f.method==="V60"&&r.f.tool==="V60 02 زجاج"&&r.f.filter==="Sibarist"&&r.f.grinder==="1Zpresso K-Ultra"&&r.f.water==="Volvic");
check("grind loses the micron note, temp and weights lose their units",r.f.grind==="3.0"&&r.f.temp==="93"&&r.f.dose==="15"&&r.f.yield==="250",JSON.stringify([r.f.grind,r.f.temp,r.f.dose,r.f.yield]));
check("total time",r.f.time==="2:50");
check("the ratio line is not a field",r.f["النسبة"]===undefined&&Object.keys(r.f).every(function(k){return /^[a-z]+$/.test(k)}));
check("pours: times from the start become durations of each pour",eq(r.pours,[["50","0:45","تفتيح"],["100","0:35",""],["100","1:30","تحريك خفيف"]]),JSON.stringify(r.pours));
check("taste keeps a colon inside the text",r.f.taste==="حلاوة جميلة: وفيه مرارة شوي");
check("pyramid notes by tier",eq(r.pyr,{top:["ياسمين","خوخ"],heart:["عسل"],base:["كاكاو","مكسرات"]}),JSON.stringify(r.pyr));
check("scores",eq(r.scores,{sw:8,ac:3}),JSON.stringify(r.scores));
check("notes and adjustments",r.f.notes==="يحتاج اخشن شوي"&&eq(r.adj,["أخشن","حرارة أقل"]));
check("nothing from the footer",JSON.stringify(r).indexOf("h2beanbook")<0);
check("count is positive",r.count>20,String(r.count));

var t=P.parse("[DAK] Surf Jam — V60\n\nالمحمصة: DAK\nالمحصول: Surf Jam");
check("title line plus fields: no duplicate",t.f.roaster==="DAK"&&t.f.coffee==="Surf Jam"&&t.f.method==="V60");
var t2=P.parse("[Onyx] Southern Weather — Kalita");
check("title only gives roaster, coffee and method",eq(t2.f,{roaster:"Onyx",coffee:"Southern Weather",method:"Kalita"}),JSON.stringify(t2.f));
var ar=P.parse("الجرعة: ١٥ غ\nالناتج: ٢٥٠ غ\nالحرارة: ٩٣°\nالوقت الكلي: ٢:٥٠\nالحلاوة: ٨/١٠");
check("Arabic-Indic digits work",ar.f.dose==="15"&&ar.f.yield==="250"&&ar.f.temp==="93"&&ar.f.time==="2:50"&&ar.scores.sw===8,JSON.stringify([ar.f,ar.scores]));
var junk=P.parse("hello\nthis is not a recipe\n: nothing");
check("text that is not a post finds nothing",junk.count===0);
check("empty and null are safe",P.parse("").count===0&&P.parse(null).count===0);
var bad=P.parse("تاريخ التحميص: 31/02/2026x\nالحلاوة: 14/10");
check("a bad date and an out-of-range score are dropped",bad.f.roast===undefined&&bad.scores.sw===undefined,JSON.stringify([bad.f,bad.scores]));
var onlyTimes=P.parse("الوصفة:\n- 0:45\n- 100 مل | 1:30");
check("a pour with only a time still counts",eq(onlyTimes.pours,[["","0:45",""],["100","0:45",""]]),JSON.stringify(onlyTimes.pours));
console.log(fails?fails+" failed":"all passed");process.exit(fails?1:0);
