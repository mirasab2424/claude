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


bad = files
for attempt in range(6):
    try:
        ftp = connect()
        broken = []
        for p in bad:
            path = f'{remote}/{p.relative_to(root).as_posix()}'
            got = size(ftp, path)
            if got != p.stat().st_size:
                broken.append(p)
                print(f'попытка {attempt + 1}: {path} — {got} вместо {p.stat().st_size}, перезаливаю', flush=True)
                with p.open('rb') as fh:
                    ftp.storbinary(f'STOR {path}', fh)
        ftp.close()
        bad = broken
        if not bad:
            break
    except (OSError, EOFError, ftplib.Error) as e:
        print(f'попытка {attempt + 1}: {type(e).__name__}: {e}', flush=True)
    time.sleep(3)
else:
    sys.exit(f'Не удалось исправить: {[str(p) for p in bad]}')
print(f'Все файлы на месте: {len(files)}')
