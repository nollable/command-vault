# Command Vault

En app för att hålla kommandon i olika tekniker, man ska kunna söka, kopiera osv. I framtiden kanske en lokal AI och vectordatabas blir en verklighet för sökning. Det ska också vara lätt att komma åt programmet, eventuellt en shortcut, även via min startsida.

Byggs i små steg. Just nu går det att söka, filtrera, fylla i fält och kopiera. Att lägga till egna kommandon på sidan kommer härnäst.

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

Lägg till `?q=docker` i adressen för att länka direkt till en sökning, till exempel från en startsida.

- <http://localhost:8080/health> svarar `Healthy` när API:et är igång.
- <http://localhost:8080/api/howtos> listar alla uppgifter med sina kommandon.

Är porten upptagen kan du byta den: `VAULT_PORT=9000 docker compose up`.

## Startpaketet

Kommandona ligger i `src/CommandVault.Infrastructure/StarterPack/Data`, en JSON-fil per teknik. De läses in när databasen är tom och aldrig annars, så dina egna ändringar skrivs inte över.

Ändringar i filerna syns därför bara i en ny databas. För att börja om lokalt: `docker compose down -v`. Det raderar allt du har lagt in själv.

Vill du starta helt tomt sätter du miljövariabeln `StarterPack__Enabled=false`.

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
