# Command Vault

En app för att hålla kommandon i olika tekniker, man ska kunna söka, kopiera osv. I framtiden kanske en lokal AI och vectordatabas blir en verklighet för sökning. Det ska också vara lätt att komma åt programmet, eventuellt en shortcut, även via min startsida.

Byggs i små steg. Just nu går det att söka, fylla i fält, kopiera, följa flöden, öva och lägga till egna kommandon.

## Kom igång

```bash
docker compose up --build
```

Öppna sedan <http://localhost:8080>. Ett startpaket med kommandon finns med från början.

| Tangent | Vad den gör |
|---|---|
| `/` | Hoppar till sökfältet |
| `Enter` | Kopierar första träffen, eller hoppar till ett fält som behöver fyllas i |
| `Esc` | Tömmer sökfältet |

Under fliken **Flaggor** står vad `-p`, `-it` och andra flaggor betyder, sorterat per kommando, med vanliga kombinationer att kopiera. Samma flagga kan betyda olika saker i olika kommandon. Sök på `-p` för att se alla. Under varje kommando finns också **Vad betyder …?**, som förklarar just de flaggor som används där.

Under fliken **Flöden** finns vanliga arbetssätt steg för steg, till exempel att lösa en mergekonflikt. Söker du på ett kommando och det finns ett flöde som passar visas en länk överst.

Under fliken **Öva** får du en uppgift och skriver kommandot ur minnet. Välj en teknik för att bara öva på den. Det du svarar fel på kommer oftare, och ett kommando räknas som att du kan det efter tre rätt i rad. Resultatet sparas i webbläsaren, inte i databasen.

Under fliken **Lägg till** sparar du egna kommandon. Skriv `{{namn}}` runt det som ändras från gång till gång, så blir det ett fält. Finns inte tekniken skapas den. Egna kommandon är märkta **Egen** och går att ta bort. Kommandona i startpaketet går inte att ta bort.

Lägg till `?q=docker` i adressen för att länka direkt till en sökning, till exempel från en startsida.

- <http://localhost:8080/health> svarar `Healthy` när API:et är igång.
- <http://localhost:8080/api/howtos> listar alla uppgifter med sina kommandon.

Är porten upptagen kan du byta den: `VAULT_PORT=9000 docker compose up`.

## Startpaketet

Kommandona ligger i `src/CommandVault.Infrastructure/StarterPack/Data`, en JSON-fil per teknik. Flödena ligger i `StarterPack/flows.json` och pekar på kommandon i de filerna. Varje gång API:et startar uppdateras databasen så att den stämmer med filerna. Kommandon du har lagt in själv på sidan ändras aldrig.

Flaggorna ligger i samma filer, under `flagGroups`. Lägger du till ett kommando med en flagga som saknar förklaring går ett test sönder och säger vilken.

Ändrar du i filerna räcker det alltså med `docker compose up --build`. Databasen behöver inte tömmas. Vill du ändå börja om från början: `docker compose down -v`.

> **Varning:** `-v` raderar databasen, även allt du har lagt in själv. Vanliga `docker compose down` rör den inte.

Vill du starta helt tomt sätter du miljövariabeln `StarterPack__Enabled=false`.

## Backup

Tjänsten `backup` sparar en kopia av databasen varje dag i mappen `backups` och behåller de 14 senaste. Den första kommer ungefär en minut efter start.

Så här läser du tillbaka en kopia. Det som har ändrats sedan kopian togs försvinner.

```bash
docker compose stop api
docker compose run --rm --entrypoint sqlite3 backup /data/vault.db ".restore /backups/vault-2026-12-23.db"
docker compose start api
```

Kopiorna ligger på samma maskin som databasen. Går disken sönder försvinner båda, så kopiera mappen till en annan dator ibland.

## Utveckla

Starta API:et och sidan i var sitt fönster. Sidan laddas om när du sparar.

```bash
dotnet run --project src/CommandVault.Api
cd web && npm install && npm run dev
```

## Tester

```bash
dotnet test
cd web && npm test
```

## Projekten

| Projekt | Ansvar |
|---|---|
| `CommandVault.Api` | Tar emot anrop och svarar |
| `CommandVault.Core` | Klasserna och reglerna |
| `CommandVault.Infrastructure` | EF Core och SQLite |
| `web` | Sidan, byggd med React och TypeScript |

## Ändra datamodellen

```bash
dotnet ef migrations add NamnPåÄndringen -p src/CommandVault.Infrastructure -s src/CommandVault.Api
```

Migrationen körs automatiskt nästa gång API:et startar.
