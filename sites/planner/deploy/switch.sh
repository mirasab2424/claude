#!/usr/bin/env bash
# Переключение to-do-miras.page.gd со старого трекера на «Планирование жизни» и обратно. На хостинге есть только FTP.
#
#   FTP_SERVER=… FTP_USERNAME=… FTP_PASSWORD=… FTP_SERVER_DIR=/…/htdocs/ switch.sh <команда>
#
#   open      закрыть папку _next от браузера (до заливки в неё)
#   push СБОРКА next|live   залить сборку в _next/site или обновить сайт на домене: только изменённое, по списку
#             хешей с прошлой заливки (server/deploy-manifest). После обрыва повторить
#   prepare   дописать к залитому сайту .env и папки storage (ENV_FILE — путь к .env; готовый на сервере не меняется)
#   switch    старый сайт → _old/site, новый _next/site → корень. Файлы только переименовываются
#   rollback  вернуть старый сайт, новый — обратно в _next/site вместе с его базой
#   cleanup   удалить _old и _next. Необратимо, только с CONFIRM=delete-old-site
#   is-live   успех, если на домене уже новый сайт (проверка перед обычным обновлением)
#   is-old    успех, если на домене старый трекер
#   status    что сейчас стоит на домене
#
# Каждую команду можно повторить после обрыва связи: она продолжит с того же места.
# Остальные сайты аккаунта не затрагиваются: всё происходит внутри FTP_SERVER_DIR.
set -euo pipefail
export LC_ALL=C.UTF-8

: "${FTP_SERVER:?}" "${FTP_USERNAME:?}" "${FTP_PASSWORD:?}" "${FTP_SERVER_DIR:?}"
DIR=${FTP_SERVER_DIR%/}
# Защита от опечатки в секрете: работаем только в папке htdocs отдельного домена, не в общем корне.
[[ "$DIR" =~ ^/[^/]+/htdocs$ ]] || { echo "FTP_SERVER_DIR должен быть вида /домен/htdocs/"; exit 1; }

TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT; chmod 700 "$TMP"

ftp() { # команды lftp приходят на stdin
  {
    echo 'set ftp:ssl-allow no'; echo 'set net:max-retries 5'; echo 'set net:timeout 30'
    echo 'set net:reconnect-interval-base 5'; echo 'set ftp:list-options -a'; echo 'set cmd:fail-exit yes'
    echo "open -u \"$FTP_USERNAME\",\"$FTP_PASSWORD\" \"$FTP_SERVER\""
    cat
  } > "$TMP/rc"
  lftp -f "$TMP/rc"
}
list() { # содержимое папки → $TMP/names. Сбой связи — остановка: «не смог прочитать» нельзя принять за «пусто»
  ftp > "$TMP/raw" <<<"cd \"$DIR/$1\"
cls -1" || { echo "Не удалось прочитать папку ${1:-сайта}, остановка" >&2; exit 3; }
  sed 's|/$||' "$TMP/raw" | grep -vxE '\.\.?' > "$TMP/names" || true
}
has() { list "$1"; grep -qxF -- "$2" "$TMP/names"; } # есть ли имя в папке
dir_has() { has "" "$1" && has "$1" "$2"; }         # папка верхнего уровня есть, и в ней есть имя

closed_dir() { # создать закрытую от браузера папку с site/ внутри
  printf '%s\n' '<IfModule mod_authz_core.c>' '    Require all denied' '</IfModule>' \
    '<IfModule !mod_authz_core.c>' '    Order deny,allow' '    Deny from all' '</IfModule>' > "$TMP/.htaccess"
  { has "" "$1" || echo "mkdir \"$DIR/$1\""
    dir_has "$1" site || echo "mkdir \"$DIR/$1/site\""
    echo "put \"$TMP/.htaccess\" -o \"$DIR/$1/.htaccess\""; } > "$TMP/cmds"
  ftp < "$TMP/cmds"
}
mark() { echo "$(date -u +%FT%TZ)" > "$TMP/mark"; ftp <<<"put \"$TMP/mark\" -o \"$DIR/_old/$1\""; }
unmark() { if has _old "$1"; then ftp <<<"rm \"$DIR/_old/$1\""; fi; }

move_all() { # move_all откуда куда: переименовать всё, кроме служебных _old и _next
  list "$1"
  while IFS= read -r n; do
    [ -z "$1" ] && { [ "$n" = _old ] || [ "$n" = _next ]; } && continue
    [[ "$n" =~ [\"\\] ]] && { echo "Странное имя, остановка" >&2; return 1; }
    echo "mv \"$DIR/${1:+$1/}$n\" \"$DIR/${2:+$2/}$n\""
  done < "$TMP/names" > "$TMP/cmds"
  [ -s "$TMP/cmds" ] || return 0
  ftp < "$TMP/cmds"
}

push() { # push сборка папка: в 8 соединений; точка входа и метка версии — последними
  local src; src=$(cd "$1" && pwd); local to="$2"; local stage="$TMP/stage" last="$TMP/last"
  [ -f "$src/index.php" ] && [ -f "$src/server/deploy-version" ] || { echo "$1 — не сборка сайта"; exit 1; }
  if (cd "$src" && find . -name .env -o -name '*.sqlite*' -o -path './server/storage/*') | grep -q .; then
    echo "В сборке есть .env, база или storage, остановка"; exit 1; fi
  (cd "$src" && find . -type f ! -path ./server/deploy-manifest -print0 | sort -z | xargs -0 sha256sum) > "$TMP/new"
  : > "$TMP/old"
  if has "$to" server && has "${to:+$to/}server" deploy-manifest; then
    ftp <<<"get \"$DIR/${to:+$to/}server/deploy-manifest\" -o \"$TMP/old.got\""; mv "$TMP/old.got" "$TMP/old"
  fi
  # Изменённые и новые файлы; исчезнувшие удаляем в конце.
  grep -vxFf "$TMP/old" "$TMP/new" | cut -c67- > "$TMP/changed" || true
  [ -s "$TMP/old" ] || cut -c67- "$TMP/new" > "$TMP/changed"
  comm -23 <(cut -c67- "$TMP/old" | sort) <(cut -c67- "$TMP/new" | sort) > "$TMP/gone"
  echo "Залить: $(wc -l < "$TMP/changed"), удалить: $(wc -l < "$TMP/gone"), всего в сборке: $(wc -l < "$TMP/new")"
  mkdir -p "$stage" "$last/server"
  (cd "$src" && xargs -r -d '\n' cp --parents -t "$stage" < "$TMP/changed")
  local f
  for f in index.html sw.js index.php .htaccess server/deploy-version; do
    if [ -f "$stage/$f" ]; then mv "$stage/$f" "$last/$f"; fi
  done
  cp "$TMP/new" "$TMP/manifest"
  { echo "mirror -R --parallel=8 --no-perms --transfer-all \"$stage\" \"$DIR${to:+/$to}\""
    echo "mirror -R --no-perms --transfer-all \"$last\" \"$DIR${to:+/$to}\""
    while IFS= read -r f; do echo "rm -f \"$DIR/${to:+$to/}${f#./}\""; done < "$TMP/gone"
    echo "put \"$TMP/manifest\" -o \"$DIR/${to:+$to/}server/deploy-manifest\""; } > "$TMP/cmds"
  ftp < "$TMP/cmds"
}

case "${1:-}" in
  push)
    case "${3:-}" in next) push "$2" _next/site ;; live) push "$2" "" ;; *) echo "Куда: next или live"; exit 2 ;; esac
    echo "Залито" ;;
  open)
    closed_dir _next ;;
  prepare)
    has _next/site index.php || { echo "В _next/site нет сайта"; exit 1; }
    mkdir -p "$TMP/storage"/{app/private,app/public,framework/cache/data,framework/sessions,framework/views,logs}
    find "$TMP/storage" -type d -empty -exec touch {}/.gitignore \;
    { has _next/site/server .env || { touch "$ENV_FILE.used"; echo "put \"${ENV_FILE:?}\" -o \"$DIR/_next/site/server/.env\""; }
      echo "mirror -R --no-perms \"$TMP/storage\" \"$DIR/_next/site/server/storage\""; } > "$TMP/cmds"
    ftp < "$TMP/cmds"
    echo "Готово к переключению" ;;
  switch)
    dir_has _old done && { echo "Уже переключено"; exit 0; }
    if ! dir_has _old new-started; then
      # Старый сайт трогаем, только если новый лежит целиком.
      for f in index.php index.html .htaccess server; do has _next/site "$f" || { echo "Нет _next/site/$f, остановка"; exit 1; }; done
      for f in .env .htaccess deploy-version deploy-manifest vendor storage; do has _next/site/server "$f" || { echo "Нет server/$f, остановка"; exit 1; }; done
      closed_dir _old
      move_all "" _old/site
      mark new-started
    fi
    move_all _next/site ""
    mark done
    echo "Переключено: на домене новый сайт, старый в _old/site" ;;
  rollback)
    has "" _old || { echo "Папки _old нет: возвращать нечего"; exit 1; }
    if has _old new-started; then
      closed_dir _next
      move_all "" _next/site
      unmark done
      unmark new-started
    fi
    move_all _old/site ""
    ftp <<<"rm -r \"$DIR/_old\""
    echo "Возвращён старый сайт, новый в _next/site" ;;
  cleanup)
    [ "${CONFIRM:-}" = delete-old-site ] || { echo "Нужно подтверждение CONFIRM=delete-old-site"; exit 1; }
    dir_has _old done || { echo "Переключение не завершено, не удаляю"; exit 1; }
    { echo "rm -r \"$DIR/_old\""; if has "" _next; then echo "rm -r \"$DIR/_next\""; fi; } > "$TMP/cmds"
    ftp < "$TMP/cmds"
    echo "Старый сайт удалён с сервера" ;;
  is-live)
    # index.html есть только у нового сайта; незаконченное переключение обновлять нельзя
    has "" index.html || { echo "На домене не новый сайт"; exit 1; }
    if has "" _old && ! has _old done; then echo "Переключение не завершено"; exit 1; fi ;;
  is-old)
    if has "" index.html || has "" _old; then echo "На домене не старый сайт, заливать трекер нельзя"; exit 1; fi ;;
  status)
    if dir_has _old done; then echo "На домене новый сайт, старый в _old"
    elif has "" _old; then echo "Переключение прервано: повторить switch или сделать rollback"
    elif has "" _next; then echo "На домене старый сайт, новый готовится в _next"
    else echo "На домене один сайт, служебных папок нет"; fi ;;
  *) sed -n '2,21p' "$0"; exit 2 ;;
esac
