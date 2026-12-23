# Command Vault

En app för att hålla kommandon i olika tekniker, man ska kunna söka, kopiera osv. I framtiden kanske en lokal AI och vectordatabas blir en verklighet för sökning. Det ska också vara lätt att komma åt programmet, eventuellt en shortcut, även via min startsida.

Byggs i små steg. Just nu finns API:et med datamodellen, men inget innehåll och ingen sida än.

## Kom igång

```bash
docker compose up --build
```

- <http://localhost:8080/health> svarar `Healthy` när API:et är igång.
- <http://localhost:8080/api/howtos> listar alla uppgifter med sina kommandon. Den är tom tills startpaketet finns.

Är porten upptagen kan du byta den: `VAULT_PORT=9000 docker compose up`.

## Tester

```bash
dotnet test
```

## Projekten

| Projekt | Ansvar |
|---|---|
| `CommandVault.Api` | Tar emot anrop och svarar |
| `CommandVault.Core` | Klasserna och reglerna |
| `CommandVault.Infrastructure` | EF Core och SQLite |

## Ändra datamodellen

```bash
dotnet ef migrations add NamnPåÄndringen -p src/CommandVault.Infrastructure -s src/CommandVault.Api
```

Migrationen körs automatiskt nästa gång API:et startar.
