// Tell Bing, Yandex and other IndexNow engines that pages changed. Run after each deploy:
//   node scripts/indexnow.mjs
const host = "birthdaybuddy.party";
const key = "4b800b221e04b7391d72668e84bd49cb";
const paths = ["", "/wishes", "/gift-ideas", "/namedays", ...["mother","father","grandmother","friend","colleague","partner"].map((x) => `/wishes/${x}`), ...["kids-3-6","kids-7-12","teen","for-her","for-him","parents-60"].map((x) => `/gift-ideas/${x}`), "/privacy", "/terms"];
const urlList = paths.flatMap((p) => ["bg", "en"].map((l) => `https://${host}/${l}${p}`));
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList }),
});
console.log(res.status, res.statusText);
