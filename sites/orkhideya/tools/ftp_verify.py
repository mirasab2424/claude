"""Сверяет размеры файлов на FTP с локальными и перезаливает отличающиеся (InfinityFree иногда сохраняет файл пустым).
python3 ftp_verify.py локальная_папка удалённая_папка; доступы — в FTP_SERVER, FTP_USERNAME, FTP_PASSWORD."""
import ftplib, os, pathlib, sys, time

root, remote = pathlib.Path(sys.argv[1]), sys.argv[2].rstrip('/')
files = sorted(p for p in root.rglob('*') if p.is_file())


def connect():
    ftp = ftplib.FTP(os.environ['FTP_SERVER'], timeout=30)
    ftp.login(os.environ['FTP_USERNAME'], os.environ['FTP_PASSWORD'])
    ftp.voidcmd('TYPE I')
    return ftp


def size(ftp, path):
    try:
        return ftp.size(path)
    except ftplib.error_perm:
        return None


def fine(p, got):
    want = p.stat().st_size
    if p.suffix in {'.webp', '.png', '.jpg'}:  # хостинг сам пережимает картинки после загрузки
        return bool(got) and got > want * 0.5
    return got == want


bad = files
time.sleep(5)  # сразу после загрузки хостинг ещё обрабатывает файлы
for attempt in range(6):
    try:
        ftp = connect()
        broken = []
        for p in bad:
            path = f'{remote}/{p.relative_to(root).as_posix()}'
            got = size(ftp, path)
            if not fine(p, got):
                broken.append(p)
                print(f'попытка {attempt + 1}: {path} — {got} вместо {p.stat().st_size}, перезаливаю', flush=True)
                try:  # пустой файл хостинг не даёт перезаписать, но даёт удалить
                    ftp.delete(path)
                except ftplib.error_perm as e:
                    print(f'  удаление: {e}', flush=True)
                try:
                    with p.open('rb') as fh:
                        ftp.storbinary(f'STOR {path}', fh)
                except ftplib.error_perm as e:  # файл занят обработкой — вернёмся к нему в следующей попытке
                    print(f'  {e}', flush=True)
        ftp.close()
        bad = broken
        if not bad:
            break
    except (OSError, EOFError, ftplib.Error) as e:
        print(f'попытка {attempt + 1}: {type(e).__name__}: {e}', flush=True)
    time.sleep(10)
else:
    sys.exit(f'Не удалось исправить: {[str(p) for p in bad]}')
print(f'Все файлы на месте: {len(files)}')
