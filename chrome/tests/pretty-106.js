"use strict";
/* Test pretty print 1.0.6: XML/JSON hop le thi thut le, khong chac thi giu nguyen.
   Du lieu gia. Chay: node tests/pretty-106.js */
const assert = require("node:assert");
const path = require("node:path");
const PrettyPrint = require(path.join(__dirname, "..", "pretty.js"));
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log("PASS", name); }
function eq(name, actual, expected) {
  assert.strictEqual(actual, expected, name); passed++; console.log("PASS", name);
}

const xml = '<?xml version="1.0" encoding="UTF-8"?><!-- ghi chu -->' +
  '<root a="1 > 0" b=\'x\'><item id="1">Du lieu gia</item><empty/>' +
  '<x><![CDATA[<b>&]]></x><mix>Xin <b>chao</b> ban</mix>' +
  '<nested><deep><leaf>1</leaf></deep></nested></root>';
eq("XML khai bao/comment/thuoc tinh/CDATA/tu dong/hon hop",
  PrettyPrint.pretty(xml),
  '<?xml version="1.0" encoding="UTF-8"?>\n<!-- ghi chu -->\n' +
  '<root a="1 > 0" b=\'x\'>\n' +
  '  <item id="1">Du lieu gia</item>\n  <empty/>\n' +
  '  <x><![CDATA[<b>&]]></x>\n  <mix>Xin <b>chao</b> ban</mix>\n' +
  '  <nested>\n    <deep>\n      <leaf>1</leaf>\n    </deep>\n  </nested>\n</root>');
eq("XML pretty idempotent", PrettyPrint.pretty(PrettyPrint.pretty(xml)),
  PrettyPrint.pretty(xml));
eq("XML giu khoang trang trong text",
  PrettyPrint.pretty("<root>  <a>  giu  khoang  </a>  </root>"),
  "<root>\n  <a>  giu  khoang  </a>\n</root>");
eq("XML entity giu nguyen",
  PrettyPrint.pretty("<root><a>caf&eacute; &amp; &#65;</a></root>"),
  "<root>\n  <a>caf&eacute; &amp; &#65;</a>\n</root>");
eq("XML DOCTYPE don gian",
  PrettyPrint.pretty("<!DOCTYPE root><root><a/></root>"),
  "<!DOCTYPE root>\n<root>\n  <a/>\n</root>");
for (const bad of ["<root><a></root>", "<root><a>1</a>", "<p>Mot<br>Hai</p>",
  "<root a=1><b/></root>", "<root><a></b></root>", "<!-- hong -- --><root/>",
  "<!DOCTYPE root [<!ENTITY x 'y'>]><root/>", "<root/><root2/>", "text<root/>"]) {
  eq("XML loi/khong chac giu nguyen: " + bad.slice(0, 24),
    PrettyPrint.pretty(bad), bad);
}

eq("JSON indent 2, giu so/chuoi goc",
  PrettyPrint.pretty('{"a":[1,2,{"b":"x,y:z"}],"c":{},"d":[],"n":1e2}'),
  '{\n  "a": [\n    1,\n    2,\n    {\n      "b": "x,y:z"\n    }\n  ],\n' +
  '  "c": {},\n  "d": [],\n  "n": 1e2\n}');
eq("JSON mang goc", PrettyPrint.pretty('[1,{"a":"b"}]'),
  '[\n  1,\n  {\n    "a": "b"\n  }\n]');
for (const bad of ['{"a":}', '{"a":1,}', "[1,2", "{a:1}"]) {
  eq("JSON loi giu nguyen: " + bad, PrettyPrint.pretty(bad), bad);
}
eq("text thuong giu nguyen", PrettyPrint.pretty("Xin chao\n  the gioi"),
  "Xin chao\n  the gioi");
eq("chuoi rong giu nguyen", PrettyPrint.pretty(""), "");
ok("so JSON don le khong doi", PrettyPrint.pretty("123") === "123");

console.log("\nTONG pretty-106 (Node, du lieu gia): " + passed + " PASS, 0 FAIL");
