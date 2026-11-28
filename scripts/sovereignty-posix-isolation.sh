#!/usr/bin/env bash
# Voting kernel boundary proof on ubuntu-latest; test identities are NOT customers.
set -euo pipefail
if [ "$(uname -s)" != "Linux" ]; then echo 'POSIX_KERNEL_REQUIRED' >&2; exit 1; fi
command -v sudo >/dev/null
NODE="$(command -v node)"
ROOT="$(mktemp -d /tmp/ikant-sovereignty-os.XXXXXX)"
chmod 0755 "$ROOT"
GROUP="ikant_state_read_ci"
WRITER="ikant_writer_ci"
REVIEWER="ikant_reviewer_ci"
GENERATOR="ikant_generator_ci"
cleanup(){
 sudo userdel "$GENERATOR" >/dev/null 2>&1 || true
 sudo userdel "$REVIEWER" >/dev/null 2>&1 || true
 sudo userdel "$WRITER" >/dev/null 2>&1 || true
 sudo groupdel "$GROUP" >/dev/null 2>&1 || true
 sudo rm -rf "$ROOT" >/dev/null 2>&1 || true
}
trap cleanup EXIT
sudo groupadd "$GROUP"
sudo useradd --system --no-create-home --shell /usr/sbin/nologin --gid "$GROUP" "$WRITER"
sudo useradd --system --no-create-home --shell /usr/sbin/nologin --gid "$GROUP" "$REVIEWER"
sudo useradd --system --no-create-home --shell /usr/sbin/nologin "$GENERATOR"
STATE="$ROOT/state"
KEYDIR="$ROOT/reviewer"
DB="$STATE/writer.db"
SECRET="$KEYDIR/reviewer-key.pem"
sudo install -d -o "$WRITER" -g "$GROUP" -m 0750 "$STATE"
sudo install -d -o "$REVIEWER" -g "$GROUP" -m 0700 "$KEYDIR"
sudo -u "$WRITER" "$NODE" --input-type=module -e '
 import {DatabaseSync} from "node:sqlite";
 const db=new DatabaseSync(process.argv[1]);
 db.exec("CREATE TABLE evidence(n INTEGER NOT NULL); INSERT INTO evidence(n) VALUES (1);");
 db.close();
' "$DB" >/dev/null 2>&1
sudo chmod 0640 "$DB"
sudo -u "$REVIEWER" /bin/sh -c 'umask 077; printf "TEST_KEY_NOT_REAL_CRYPTO_MATERIAL" > "$1"' reviewer "$SECRET"
sudo chmod 0600 "$SECRET"
# Kernel/UID separation: reader may read source but may never modify it.
sudo -u "$REVIEWER" test -r "$DB"
sudo -u "$REVIEWER" test ! -w "$DB"
sudo -u "$REVIEWER" "$NODE" --input-type=module -e '
 import {DatabaseSync} from "node:sqlite";
 const db=new DatabaseSync(process.argv[1],{readOnly:true});
 const row=db.prepare("SELECT count(*) AS n FROM evidence").get();
 if(row.n!==1)process.exit(3);
 db.close();
' "$DB" >/dev/null 2>&1
# The producer cannot read signing material OR open the DB using raw SQLite.
sudo -u "$GENERATOR" test ! -r "$DB"
sudo -u "$GENERATOR" test ! -r "$SECRET"
sudo -u "$WRITER" test ! -r "$SECRET"
if sudo -u "$GENERATOR" "$NODE" --input-type=module -e '
 import {DatabaseSync} from "node:sqlite";
 const db=new DatabaseSync(process.argv[1],{readOnly:true});
 db.prepare("SELECT * FROM evidence").all();
 db.close();
' "$DB" >/dev/null 2>&1; then
 echo 'POSIX_PRODUCER_RAW_SQL_BYPASS' >&2
 exit 1
fi
# Active writer can still do its single authorized SQLite write.
sudo -u "$WRITER" "$NODE" --input-type=module -e '
 import {DatabaseSync} from "node:sqlite";
 const db=new DatabaseSync(process.argv[1]);
 db.exec("INSERT INTO evidence(n) VALUES (2);");
 if(db.prepare("SELECT count(*) AS n FROM evidence").get().n!==2)process.exit(5);
 db.close();
' "$DB" >/dev/null 2>&1
printf '%s\n' '{"schema":"ikant-sovereignty-posix-identity-proof/1","status":"PASS_SCOPED_KERNEL","reviewer_db_read":true,"reviewer_db_write":false,"generator_db_read":false,"generator_reviewer_key_read":false,"writer_key_read":false,"writer_db_write":true,"real_customer_deployment":"NOT_ATTESTED"}'
