#!/bin/sh
# Sparar en kopia av databasen per dag i /backups och behåller de 14 senaste.
# Kollar varje minut, så dagens kopia tas även om Pi:n har varit avstängd en stund.

while true; do
  sleep 60 # först, så att API:et hinner skapa databasen vid första starten
  file="/backups/vault-$(date +%F).db"
  [ -f "$file" ] && continue

  # .backup i stället för cp: kopian blir hel även om någon sparar samtidigt.
  # Först till .tmp, så att en avbruten kopia aldrig ser ut som en färdig.
  if sqlite3 /data/vault.db ".backup '$file.tmp'" && mv "$file.tmp" "$file"; then
    echo "Sparade $file"
    ls -r /backups/vault-*.db | tail -n +15 | xargs -r rm
  else
    echo "Backupen misslyckades, försöker igen om en minut" >&2
  fi
done
