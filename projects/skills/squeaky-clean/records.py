#!/usr/bin/env python3
"""records.py: the vault for session record folders.

Record folders are the working papers sessions keep under
~/.claude/projects/<project>/<folder>/ (reader notes, refutes, council records, measurement
output, walk screenshots). They are in no git repo: one week of them is bigger than the whole
project repo, and they are private. Two laptop losses took some with them (2026-11-19,
2026-12-04), and a OneDrive copy was slow, noisy and restored 19 of 28 folders without saying
so (2026-12-13). This replaced it the same night (Briggsy: close only, nothing during a
session, nothing downloaded that nobody asked for).

The vault is the PRIVATE GitHub repo mbriggsy/claude-records. Each record folder is ONE packed
file (tar + zstd), stored as a release asset in that month's release, `records-YYYY-MM`.
GitHub's page on releases: each file under 2 GiB, "no limit on the total size of a release,
nor bandwidth usage". The asset's name carries everything a restore needs:

    <project>__<folder>__<fingerprint>__<files>f__<bytes>b.tar.zst

The fingerprint is the first 12 characters of a SHA-256 over the folder's file list (path,
size, modified time to the second), so "is this folder already in the vault?" is a name
comparison.

    python records.py backup              send every folder that is new or changed (the close runs this)
    python records.py backup --dry-run    say what a backup would do, send nothing
    python records.py list                what the vault holds
    python records.py fetch <folder>...   bring folders back from the vault (a new laptop, or a missing folder)
    python records.py fetch --all         bring back every folder that is not on this laptop

The records on this laptop's disk are the working copy. Nothing is downloaded unless a
session asks for a folder that is missing.

What a backup keeps: every file in every record folder, in every project. A record folder is
every folder directly under a project folder except `memory` (the claude-config repo has it)
and Claude Code's own session folders (named with a UUID). Left out at any depth: folders
named node_modules, .git, dist, parent or frozen-* (probe copies of a repo), and every
junction or link.

Rules that keep it from ever losing a copy:
  - An upload is checked against GitHub's own SHA-256 of what arrived before anything else
    happens. A mismatch deletes the new asset and fails the folder.
  - The old archive of a folder is deleted only after its replacement is checked and written
    down, and only when it is a copy this laptop itself sent or fetched (state.json). A run
    that dies in the middle is finished by the next one.
  - A copy this laptop has never seen (another laptop's) is never deleted or replaced. If the
    folder here has not changed since this laptop last sent or fetched it, the other copy is
    simply newer and nothing happens. If the folder here HAS changed, it is reported as a
    CONFLICT and both are left alone until someone runs `backup --keep-mine <folder>`, which
    adds this laptop's copy beside the other one.
  - The vault mirrors the folder as it is at close: files deleted from a folder are gone from
    its next archive. It guards against losing the laptop, not against a wrong delete.
  - A fetch never writes over a folder that is already here and different.

Exit 0: everything named is in the vault (or fetched). Exit 1: something failed; every failure
is a line starting RECORDS. The close report carries those lines.
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import time

if os.name != 'nt':
    print('Records vault: this runs on the Windows laptop only; nothing to do here.')
    sys.exit(0)
if sys.version_info < (3, 14):
    print('RECORDS FAILED: needs Python 3.14 or newer (its tarfile writes zstd); this is ' + sys.version.split()[0])
    sys.exit(1)

import ctypes
import msvcrt

sys.stdout.reconfigure(errors='backslashreplace')   # a name the console cannot print must not stop a run

REPO = 'mbriggsy/claude-records'
HOME = os.path.expanduser('~')
PROJECTS = os.path.join(HOME, '.claude', 'projects')
WORK = os.path.join(HOME, '.claude', 'records-work')   # per-laptop: state, lock, temp files. In no repo.
STATE = os.path.join(WORK, 'state.json')
TMP = os.path.join(WORK, 'tmp')

SKIP_DIRS = {'node_modules', '.git', 'dist', 'parent'}
SKIP_PREFIX = 'frozen-'
SESSION_FOLDER = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-')
SAFE_NAME = re.compile(r'^[A-Za-z0-9._-]+$')          # GitHub rewrites other characters in asset names
ASSET_NAME = re.compile(r'^(?P<project>.+?)__(?P<folder>.+)__(?P<fp>[0-9a-f]{12})__(?P<files>\d+)f__(?P<bytes>\d+)b\.tar\.zst$')
ASSET_LIMIT = 2 * 1024 ** 3 - 16 * 1024 ** 2          # GitHub: each release file under 2 GiB

failures = []


def fail(msg):
    failures.append(msg)
    print('RECORDS FAILED: ' + msg, flush=True)


def lp(path):
    """A path Windows accepts past 260 characters (record folders reach 365)."""
    path = os.path.abspath(path)
    return path if path.startswith('\\\\?\\') else '\\\\?\\' + path


def mb(n):
    return f'{n / 1024 ** 2:,.1f} MB'


# ---------- reading the folders ----------

def record_folders():
    """[(project, folder, path)] for every record folder on this laptop."""
    out = []
    if not os.path.isdir(PROJECTS):
        return out
    for project in sorted(os.listdir(PROJECTS)):
        pdir = os.path.join(PROJECTS, project)
        if not os.path.isdir(pdir):
            continue
        with os.scandir(pdir) as it:
            for e in sorted(it, key=lambda e: e.name):
                if e.is_symlink() or e.is_junction() or not e.is_dir(follow_symlinks=False):
                    continue
                if e.name == 'memory' or SESSION_FOLDER.match(e.name):
                    continue
                out.append((project, e.name, e.path))
    return out


def scan(folder):
    """Every file a backup keeps, as sorted (relative path, size, modified second)."""
    root = lp(folder)
    files, stack = [], [root]
    while stack:
        d = stack.pop()
        try:
            entries = list(os.scandir(d))
        except FileNotFoundError:   # a live session removed the folder since it was listed
            continue
        for e in entries:
            if e.is_symlink() or e.is_junction():
                continue
            if e.is_dir(follow_symlinks=False):
                if e.name in SKIP_DIRS or e.name.startswith(SKIP_PREFIX):
                    continue
                stack.append(e.path)
            elif e.is_file(follow_symlinks=False):
                # os.stat, not the directory listing: Windows keeps the listing's size and
                # time stale for a file a process still holds open.
                try:
                    st = os.stat(e.path)
                except FileNotFoundError:   # a temp file gone since the listing
                    continue
                files.append((e.path[len(root) + 1:].replace('\\', '/'), st.st_size, int(st.st_mtime)))
    files.sort()
    return files


def fingerprint(files):
    h = hashlib.sha256()
    for rel, size, mtime in files:
        h.update(f'{rel}\t{size}\t{mtime}\n'.encode('utf-8'))
    return h.hexdigest()


def open_shared(path):
    """Open for reading without blocking another session's delete of the file (Python's own
    open() leaves FILE_SHARE_DELETE out). A rename OVER the file (Node fs.rename, Python
    os.replace) still fails for the moment the file is being read; no reader can prevent that."""
    k32 = ctypes.WinDLL('kernel32', use_last_error=True)
    k32.CreateFileW.restype = ctypes.c_void_p
    k32.CreateFileW.argtypes = [ctypes.c_wchar_p, ctypes.c_uint32, ctypes.c_uint32, ctypes.c_void_p,
                                ctypes.c_uint32, ctypes.c_uint32, ctypes.c_void_p]
    handle = k32.CreateFileW(path, 0x80000000, 0x1 | 0x2 | 0x4, None, 3, 0x08000000, None)
    if handle is None or handle == ctypes.c_void_p(-1).value:
        raise ctypes.WinError(ctypes.get_last_error())
    return os.fdopen(msvcrt.open_osfhandle(handle, os.O_RDONLY | os.O_BINARY), 'rb')


def pack(folder, files, dest):
    root = lp(folder)
    with tarfile.open(dest, 'w:zst', level=6) as tar:
        for rel, size, mtime in files:
            info = tarfile.TarInfo(rel)
            info.size, info.mtime, info.mode = size, mtime, 0o644
            with open_shared(root + '\\' + rel.replace('/', '\\')) as f:
                tar.addfile(info, f)   # raises if the file is now shorter than its listed size


def sha256_file(path):
    with open(path, 'rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


# ---------- GitHub ----------

def gh(*args):
    r = subprocess.run(['gh', *args], capture_output=True, text=True, encoding='utf-8', errors='replace')
    if r.returncode != 0:
        raise RuntimeError(f"gh {' '.join(args[:3])} failed: {(r.stderr or r.stdout).strip()[:500]}")
    return r.stdout


def parse_asset(a, tag):
    m = ASSET_NAME.match(a['name'])
    if not m:
        return None
    return {'id': a['id'], 'name': a['name'], 'tag': tag, 'state': a.get('state'), 'size': a.get('size', 0),
            'digest': a.get('digest'), 'created': a.get('created_at', ''), 'project': m['project'],
            'folder': m['folder'], 'fp': m['fp'], 'files': int(m['files']), 'bytes': int(m['bytes'])}


def read_vault():
    """(every archive in the vault, the release tags that exist)."""
    pages = json.loads(gh('api', '--paginate', '--slurp', f'repos/{REPO}/releases?per_page=100'))
    assets, tags = [], set()
    for page in pages:
        for rel in page:
            tags.add(rel['tag_name'])
            for a in rel.get('assets', []):
                parsed = parse_asset(a, rel['tag_name'])
                if parsed:
                    assets.append(parsed)
    return assets, tags


def upload(path, name, tag, tags):
    """Send one archive and check it against GitHub's own SHA-256. Returns the asset."""
    if tag not in tags:
        gh('release', 'create', tag, '-R', REPO, '-t', tag, '--latest=false',
           '-n', 'Session record folders packed this month, one archive per folder. Written by records.py.')
        tags.add(tag)
    local_sha = sha256_file(path)
    gh('release', 'upload', tag, path, '-R', REPO)
    time.sleep(1)   # GitHub asks for a second between writes
    rel = json.loads(gh('api', f'repos/{REPO}/releases/tags/{tag}'))
    found = [a for a in rel.get('assets', []) if a['name'] == name]
    if not found:
        raise RuntimeError(f'{name} is not listed in {tag} after the upload')
    a = found[0]
    if a.get('state') != 'uploaded' or a.get('size') != os.path.getsize(path) or a.get('digest') != 'sha256:' + local_sha:
        delete_asset(a['id'])
        raise RuntimeError(f"{name} arrived wrong (state {a.get('state')}, size {a.get('size')}, digest {a.get('digest')}); removed it")
    return parse_asset(a, tag)


def delete_asset(asset_id):
    gh('api', '-X', 'DELETE', f'repos/{REPO}/releases/assets/{asset_id}')
    time.sleep(1)


# ---------- this laptop's state ----------

def load_state():
    try:
        with open(STATE, encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return {}
    except ValueError:   # cut short by a hard power-off; unchanged folders adopt their vault copy again
        print('Records vault: state.json was unreadable; starting it again from what the vault holds.')
        return {}


def save_state(state):
    os.makedirs(WORK, exist_ok=True)
    tmp = STATE + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(state, f, indent=1, sort_keys=True)
    os.replace(tmp, STATE)


def remember(state, key, fp, asset, drop=()):
    """Write down the vault copy this laptop now stands on, and the older copies of its own
    that are about to be deleted (so a delete that fails is finished by the next run)."""
    state[key] = {'fp': fp, 'asset_id': asset['id'], 'name': asset['name'], 'tag': asset['tag'],
                  'at': time.strftime('%Y-%m-%d %H:%M')}
    if drop:
        state[key]['drop'] = list(drop)
    save_state(state)


def drop_older(state, key, ids):
    for asset_id in ids:
        delete_asset(asset_id)
    if state[key].pop('drop', None) is not None:
        save_state(state)


def take_lock():
    """One run at a time. Windows drops the lock by itself if the holder dies."""
    os.makedirs(WORK, exist_ok=True)
    f = open(os.path.join(WORK, 'lock'), 'a+b')
    deadline = time.time() + 1800
    told = False
    while True:
        try:
            f.seek(0)
            msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
            return f
        except OSError:
            if time.time() > deadline:
                print('RECORDS FAILED: another records run has held the lock for 30 minutes')
                sys.exit(1)
            if not told:
                print('Records vault: another run is working; waiting for it.', flush=True)
                told = True
            time.sleep(3)


# ---------- backup ----------

def backup(keep_mine, dry_run):
    folders = record_folders()
    assets, tags = read_vault()
    state = load_state()
    if not dry_run:
        shutil.rmtree(lp(TMP), ignore_errors=True)
        os.makedirs(TMP, exist_ok=True)
    tag = time.strftime('records-%Y-%m')
    sent = sent_bytes = current = empty = 0
    for project, folder, path in folders:
        key = f'{project}/{folder}'
        if not SAFE_NAME.match(project) or not SAFE_NAME.match(folder) or '__' in project or '__' in folder:
            fail(f'{key}: the name has a character an archive name cannot carry (letters, digits, . _ - only, no double underscore); rename the folder')
            continue
        try:
            files = scan(path)
            if not files:
                empty += 1
                continue
            fp = fingerprint(files)
            total = sum(size for _, size, _ in files)
            cloud = [a for a in assets if a['project'] == project and a['folder'] == folder]
            good = [a for a in cloud if a['state'] == 'uploaded']
            mine = state.get(key) or {}

            def own(a, mine=mine):
                """A vault copy this laptop put there or fetched: the one state.json names, one it
                was in the middle of sending when a run broke off, or one it still owes a delete."""
                return (a['id'] == mine.get('asset_id') or a['id'] in mine.get('drop', ())
                        or (bool(mine.get('sending')) and a['name'] == mine['sending']))

            same = [a for a in good if a['fp'] == fp[:12] and a['files'] == len(files)]
            if same:   # this exact folder is already in the vault
                newest = max(same, key=lambda a: a['created'])
                if not dry_run:
                    # an upload that landed while the run died is finished here: drop the copy it replaced
                    older = [a['id'] for a in good if own(a) and a['id'] != newest['id']] if own(newest) else []
                    if mine.get('asset_id') != newest['id'] or mine.get('fp') != fp or mine.get('sending') or mine.get('drop'):
                        remember(state, key, fp, newest, drop=older)
                    drop_older(state, key, older)
                current += 1
                continue
            if good and mine.get('fp') == fp:
                # Unchanged here since this laptop last sent or fetched it, and the vault holds a
                # different copy: another laptop moved it on. Nothing here is new.
                print(f'  {key}: the vault holds a newer copy from another laptop; nothing new here')
                current += 1
                continue
            known = any(own(a) for a in good)
            if good and not known and folder not in keep_mine:
                other = max(good, key=lambda a: a['created'])
                fail(f"{key}: CONFLICT. The vault holds a copy this laptop never sent or fetched "
                     f"({other['files']} files, {mb(other['bytes'])}, sent {other['created'][:10]}); the folder here is different "
                     f"({len(files)} files, {mb(total)}). Left both alone. If the copy here is the one to keep, add it beside "
                     f"the other: python records.py backup --keep-mine {folder}")
                continue
            if dry_run:
                print(f'  would send {key}: {len(files)} files, {mb(total)}' + (' (replacing its older archive)' if known else ''))
                sent += 1
                continue
            archive = None
            for attempt in (1, 2):   # a session may be writing into the folder: pack, look again, pack once more
                total = sum(size for _, size, _ in files)
                name = f'{project}__{folder}__{fp[:12]}__{len(files)}f__{total}b.tar.zst'
                archive = os.path.join(TMP, name)
                try:
                    pack(path, files, archive)
                    after = scan(path)
                except OSError:   # a file shrank or went away while it was read: the folder changed
                    if attempt == 2:
                        raise
                    after = scan(path)
                if fingerprint(after) == fp and os.path.exists(archive):
                    break
                if os.path.exists(archive):
                    os.remove(archive)
                archive = None
                files, fp = after, fingerprint(after)
                if not files:
                    break
            if archive is None:
                if files:
                    fail(f'{key}: still being written (changed twice while packing); the next backup takes it')
                else:
                    empty += 1
                continue
            size = os.path.getsize(archive)
            if size > ASSET_LIMIT:
                os.remove(archive)
                fail(f'{key}: packs to {mb(size)}, over the 2 GiB a single file may be. Split the folder or clear what it does not need.')
                continue
            for junk in [a for a in cloud if a['state'] != 'uploaded' and a['name'] == name]:
                delete_asset(junk['id'])   # the leftover of an upload that died
            # Written down BEFORE the upload: if the run dies after the bytes land, the next run
            # still knows that copy is this laptop's own.
            state[key] = {**mine, 'sending': name}
            save_state(state)
            asset = upload(archive, name, tag, tags)
            os.remove(archive)
            older = [a['id'] for a in good if own(a) and a['id'] != asset['id']]
            remember(state, key, fp, asset, drop=older)
            sent += 1
            sent_bytes += size
            print(f'  sent {key}: {len(files)} files, {mb(total)} packed to {mb(size)}', flush=True)
            drop_older(state, key, older)   # the checked replacement is in and written down
        except Exception as e:   # one folder's failure must not stop the others
            fail(f'{key}: {type(e).__name__}: {e}')
    if dry_run:
        print(f'Records vault (dry run): {len(folders)} folders here, {sent} would be sent, {current} already in the vault, {empty} empty, {len(failures)} failed.')
        return
    shutil.rmtree(lp(TMP), ignore_errors=True)
    try:
        assets, _ = read_vault()
        held = [a for a in assets if a['state'] == 'uploaded']
        vault_line = f" The vault now holds {len(held)} archives, {mb(sum(a['size'] for a in held))}."
    except Exception as e:
        vault_line = f' (could not re-read the vault for its size: {e})'
    print(f'Records vault: {len(folders)} folders here, {sent} sent ({mb(sent_bytes)}), {current} already in the vault, '
          f'{empty} empty, {len(failures)} failed.' + vault_line)


# ---------- list ----------

def newest_per_folder(assets):
    best = {}
    for a in assets:
        if a['state'] != 'uploaded':
            continue
        key = (a['project'], a['folder'])
        if key not in best or a['created'] > best[key]['created']:
            best[key] = a
    return best


def list_vault():
    assets, _ = read_vault()
    best = newest_per_folder(assets)
    here = {(p, f) for p, f, _ in record_folders()}
    project = None
    for (p, f), a in sorted(best.items()):
        if p != project:
            print(p)
            project = p
        copies = sum(1 for x in assets if x['state'] == 'uploaded' and (x['project'], x['folder']) == (p, f))
        note = '' if (p, f) in here else '   not on this laptop'
        extra = f'   ({copies} copies in the vault)' if copies > 1 else ''
        print(f"  {f:<34} {a['files']:>6} files {mb(a['bytes']):>12}  packed {mb(a['size']):>10}  {a['created'][:10]}{note}{extra}")
    held = [a for a in assets if a['state'] == 'uploaded']
    print(f"Records vault: {len(best)} folders, {len(held)} archives, {mb(sum(a['size'] for a in held))} stored in {REPO}.")


# ---------- fetch ----------

def fetch_one(a, into, state):
    key = f"{a['project']}/{a['folder']}"
    dest = os.path.join(into or PROJECTS, a['project'], a['folder'])
    if os.path.exists(lp(dest)):
        files = scan(dest)
        if fingerprint(files)[:12] == a['fp'] and len(files) == a['files']:
            print(f'  {key}: already here and the same as the vault copy')
            if not into:
                remember(state, key, fingerprint(files), a)
            return
        fail(f'{key}: a folder is already at {dest} and differs from the vault copy; not touching it')
        return
    if not a['digest']:
        fail(f"{key}: GitHub lists no SHA-256 for {a['name']}, so the download cannot be checked")
        return
    os.makedirs(TMP, exist_ok=True)
    archive = os.path.join(TMP, a['name'])
    if os.path.exists(archive):
        os.remove(archive)
    gh('release', 'download', a['tag'], '-R', REPO, '-p', a['name'], '-D', TMP)
    got = sha256_file(archive)
    if 'sha256:' + got != a['digest']:
        os.remove(archive)
        fail(f"{key}: the download's SHA-256 ({got[:16]}...) is not GitHub's ({a['digest'][7:23]}...)")
        return
    stage = os.path.join(TMP, f"stage-{os.getpid()}-{a['id']}")
    shutil.rmtree(lp(stage), ignore_errors=True)
    with tarfile.open(archive, 'r:zst') as tar:
        tar.extractall(lp(stage), filter='data')
    os.remove(archive)
    files = scan(stage)
    total = sum(size for _, size, _ in files)
    if len(files) != a['files'] or total != a['bytes'] or fingerprint(files)[:12] != a['fp']:
        shutil.rmtree(lp(stage), ignore_errors=True)
        fail(f"{key}: unpacked {len(files)} files / {total} bytes, but the archive's name says {a['files']} / {a['bytes']}; nothing was put in place")
        return
    os.makedirs(lp(os.path.dirname(dest)), exist_ok=True)
    os.rename(lp(stage), lp(dest))
    if not into:
        remember(state, key, fingerprint(files), a)
    print(f"  fetched {key}: {len(files)} files, {mb(total)}, every file's size and time checked against the archive's list", flush=True)


def fetch(names, project, fetch_all, into):
    assets, _ = read_vault()
    best = newest_per_folder(assets)
    state = load_state()
    wanted = []
    if fetch_all:
        for (p, f), a in sorted(best.items()):
            if project and p != project:
                continue
            if into or not os.path.exists(lp(os.path.join(PROJECTS, p, f))):
                wanted.append(a)
    for name in names:
        hits = [a for (p, f), a in best.items() if f == name and (not project or p == project)]
        if not hits:
            fail(f'{name}: the vault has no folder by that name (python records.py list shows what it holds)')
        elif len(hits) > 1:
            fail(f"{name}: more than one project has a folder by that name ({', '.join(a['project'] for a in hits)}); add --project")
        else:
            wanted.append(hits[0])
    for a in wanted:
        try:
            fetch_one(a, into, state)
        except Exception as e:
            fail(f"{a['project']}/{a['folder']}: {type(e).__name__}: {e}")
    shutil.rmtree(lp(TMP), ignore_errors=True)
    print(f'Records vault: {len(wanted)} folders asked for, {len(failures)} failed.')


def main(argv):
    if not argv or argv[0] in ('-h', '--help', 'help'):
        print(__doc__)
        return 0
    cmd, args = argv[0], argv[1:]

    def option(flag):   # the values after a flag, removed from args
        vals = []
        while flag in args:
            i = args.index(flag)
            if i + 1 >= len(args):
                print(f'RECORDS FAILED: {flag} needs a value')
                sys.exit(1)
            vals.append(args[i + 1])
            del args[i:i + 2]
        return vals

    def switch(flag):
        if flag in args:
            args.remove(flag)
            return True
        return False

    if cmd == 'list':
        list_vault()
        return 0
    if cmd not in ('backup', 'fetch'):
        print(f'RECORDS FAILED: no command "{cmd}" (backup, list, fetch)')
        return 1
    lock = take_lock()
    try:
        if cmd == 'backup':
            keep_mine, dry_run = option('--keep-mine'), switch('--dry-run')
            if args:
                print(f"RECORDS FAILED: backup does not take {' '.join(args)}")
                return 1
            backup(keep_mine, dry_run)
        else:
            project, into, fetch_all = option('--project'), option('--into'), switch('--all')
            if not args and not fetch_all:
                print('RECORDS FAILED: name a folder to fetch, or use --all')
                return 1
            fetch(args, project[0] if project else None, fetch_all, into[0] if into else None)
    finally:
        lock.close()
    return 1 if failures else 0


if __name__ == '__main__':
    try:
        sys.exit(main(sys.argv[1:]))
    except Exception as e:   # every failure is a RECORDS line, never a bare traceback
        print(f'RECORDS FAILED: {type(e).__name__}: {e}')
        sys.exit(1)
