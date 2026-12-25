import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAny, parseDate, nameFromSummary } from "../src/lib/import-birthdays";

test("dates", () => {
  assert.deepEqual(parseDate("1990-05-17"), { y: 1990, m: 5, d: 17 });
  assert.deepEqual(parseDate("--0517"), { y: null, m: 5, d: 17 });
  assert.deepEqual(parseDate("--05-17"), { y: null, m: 5, d: 17 });
  assert.deepEqual(parseDate("17.05.1990"), { y: 1990, m: 5, d: 17 });
  assert.deepEqual(parseDate("20200517T000000Z"), { y: 2020, m: 5, d: 17 });
});

test("vcard", () => {
  const v = "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Иван Петров\r\nBDAY:1990-05-17\r\nEND:VCARD\r\nBEGIN:VCARD\r\nN:Doe;Jane;;;\r\nitem1.BDAY:--02-30\r\nEND:VCARD\r\nBEGIN:VCARD\r\nFN:Ann\r\nBDAY;VALUE=date:--1231\r\nEND:VCARD\r\nBEGIN:VCARD\r\nFN:NoDay\r\nEND:VCARD";
  assert.deepEqual(parseAny(v, "c.vcf"), [
    { name: "Иван Петров", month: 5, day: 17, year: 1990 },
    { name: "Ann", month: 12, day: 31, year: null },
  ]);
});

test("ics", () => {
  const s = "BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Maria's birthday\nDTSTART;VALUE=DATE:20250304\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:Рожден ден на Пешо\nDTSTART;VALUE=DATE:20250911\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:Dentist\nDTSTART:20250101\nEND:VEVENT\nEND:VCALENDAR";
  assert.deepEqual(parseAny(s, "x.ics").map((c) => [c.name, c.month, c.day]), [["Maria", 3, 4], ["Пешо", 9, 11]]);
  assert.equal(nameFromSummary("Birthday: Tom"), "Tom");
  assert.equal(nameFromSummary("Иван - рожден ден"), "Иван");
});

test("csv", () => {
  const c = 'First Name,Last Name,Birthday\nAnna,"Smith, Jr",1985-07-01\nBob,,--03-09\n';
  assert.deepEqual(parseAny(c, "g.csv").map((x) => [x.name, x.month, x.day, x.year]), [["Anna Smith, Jr", 7, 1, 1985], ["Bob", 3, 9, null]]);
});
