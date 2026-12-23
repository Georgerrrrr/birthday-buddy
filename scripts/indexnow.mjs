// Tell Bing, Yandex and other IndexNow engines that pages changed. Run after each deploy:
//   node scripts/indexnow.mjs
const host = "birthdaybuddy.party";
const key = "4b800b221e04b7391d72668e84bd49cb";
const paths = ["", "/wishes", "/gift-ideas", "/namedays", "/privacy", "/terms"];
const urlList = paths.flatMap((p) => ["bg", "en"].map((l) => `https://${host}/${l}${p}`));
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList }),
});
console.log(res.status, res.statusText);
