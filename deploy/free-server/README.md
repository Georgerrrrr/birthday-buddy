# Birthday Buddy на безплатен сървър, 24/7 (без компютъра)

Каква е целта: сайтът да работи денонощно на `birthdaybuddy.party`, без да зависи от домашния компютър.
Сайтът остава същият, домейнът остава същият, имейлите остават същите. Сменя се само къде работи програмата.

## Какво ти трябва
- Безплатен акаунт в **Oracle Cloud** (Always Free). Иска банкова карта само за проверка на самоличността. Oracle може да блокира за кратко 1–2 € и да ги върне; не таксува, докато не минеш на платен план.
- Твоят Cloudflare акаунт (вече го имаш).
- 30–40 минути.

## Стъпки
1. **Сървърът.** Влез в cloud.oracle.com и направи акаунт. После Compute > Instances > Create instance:
   Ubuntu 24.04, форма **Ampere (VM.Standard.A1.Flex), 2 OCPU и 12 GB RAM** (това е безплатното), диск 50 GB, свали или постави SSH ключ.
   Ако пише „Out of host capacity“, опитай друг availability domain или пробвай пак след час.
2. **Тунелът.** Cloudflare Zero Trust > Networks > Tunnels > Create a tunnel > Cloudflared. Наречи го `birthday-server`, копирай **токена**.
   В „Public hostname“ добави `birthdaybuddy.party` към `http://app:3000`. (Първо за проба сложи `test.birthdaybuddy.party`.)
3. **Файловете.** На компютъра, в PowerShell (замени `IP` с адреса на сървъра):
   `tar --exclude=node_modules --exclude=.next --exclude=local.db* -czf bb.tgz -C C:\claude birthday-buddy`
   `scp bb.tgz ubuntu@IP:~` (ключът е от стъпка 1). В пакета е и `.env` с тайните: не го качвай никъде другаде.
   После на сървъра: `tar xzf bb.tgz`, и сложи файл `~/birthday-buddy/deploy/free-server/.env` с един ред: `TUNNEL_TOKEN=...`.
4. **Пускане.** На сървъра: `bash ~/birthday-buddy/deploy/free-server/setup.sh`. Инсталира Docker, пуска сайта и тунела и слага нощно копие на базата.
5. **Данните.** Спри сайта на компютъра. Копирай `C:\claude\birthday-buddy\local.db` в `~/local.db` на сървъра и пусни `bash ~/birthday-buddy/deploy/free-server/restore-db.sh`.
6. **Превключване.** В тунела `birthday-server` смени хоста от `test.` на `birthdaybuddy.party`. Проверка: сайтът се отваря, вход, пробно напомняне.
7. **Компютърът** вече може да е изключен. Не пускай там програмата пак: ако работи на две места, напомнянията ще се пращат два пъти.

## Важно
- **Oracle може да „прибере“ празен безплатен сървър**, ако 7 дни процесорът е под 20%. Нашето приложение е почти празно. Препоръчвам да минеш на „Pay As You Go“ (не плаща нищо, докато стоиш в безплатните граници), за да не те прибират. Провери го в документацията на Oracle преди да го направиш.
- **Резервни копия:** `setup.sh` слага всяка нощ копие на базата в `~/backups` (14 дни). Сваляй ги от време на време.
- **Обновяване:** `cd ~/birthday-buddy && git pull && sudo docker compose -f deploy/free-server/docker-compose.yml up -d --build` (сайтът спира за около минута).
- **Алтернатива:** Google Cloud e2-micro (безплатна завинаги, но 1 GB RAM, САЩ, нужна карта).
