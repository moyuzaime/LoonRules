"""Shared paths and deterministic output for the standalone rule generators."""

from pathlib import Path
from tempfile import NamedTemporaryFile

GROUPS = ("Custom", "Rules/Unified", "Rules/blackmatrix7", "Rules/QuixoticHeart")


def lists(root: Path, group: str):
    # Compare POSIX paths, not platform-specific Path ordering.
    paths = (path for path in (root / group).rglob("*.list") if path.is_file())
    return sorted(paths, key=lambda path: path.as_posix())


def write_if_changed(path: Path, text: str) -> bool:
    """Keep unchanged files untouched. Replace each changed file atomically."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    data = text.encode("utf-8")
    try:
        if path.read_bytes().replace(b"\r\n", b"\n") == data:
            return False
    except FileNotFoundError:
        pass
    tmp = NamedTemporaryFile(dir=path.parent, delete=False)
    temp = Path(tmp.name)
    try:
        with tmp:
            tmp.write(data)
        temp.chmod(0o644)
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)
    return True
