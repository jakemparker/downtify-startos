#!/usr/bin/env python3
"""Move the Downtify image pin and StartOS version graph to a new upstream release.

Follows UPDATING.md and the StartOS versions guide:
- pin ghcr.io/henriquesebastiao/downtify:<version>@sha256:<index digest>
- set current.ts to '<version>:0'
- if the outgoing current.ts carries a data migration, spin it off first
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "startos/manifest/index.ts"
CURRENT = ROOT / "startos/versions/current.ts"
INDEX = ROOT / "startos/versions/index.ts"
VERSIONS_DIR = ROOT / "startos/versions"

DOCKER_TAG_RE = re.compile(
    r"(dockerTag:\s*\n\s*)'ghcr\.io/henriquesebastiao/downtify:"
    r"([0-9]+\.[0-9]+\.[0-9]+)@sha256:([0-9a-f]{64})'",
)
CURRENT_VERSION_RE = re.compile(r"^  version: '([^']+)',$", re.M)
DIGEST_RE = re.compile(r"^sha256:[0-9a-f]{64}$")
UPSTREAM_RE = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+$")
EXVER_RE = re.compile(r"^([0-9]+\.[0-9]+\.[0-9]+):([0-9]+)$")
LANGUAGES = ("en_US", "es_ES", "de_DE", "pl_PL", "fr_FR")
# Prettier switches a string to double quotes when it contains an apostrophe.
STRING_RE = r"""(?:'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")"""


def die(message: str) -> None:
    print(f"error: {message}", file=sys.stderr)
    raise SystemExit(1)


def historical_filename(exver: str) -> str:
    match = EXVER_RE.fullmatch(exver)
    if not match:
        die(f"unsupported package version '{exver}'")
    return f"v{match.group(1)}_{match.group(2)}.ts"


def historical_export(exver: str) -> str:
    match = EXVER_RE.fullmatch(exver)
    if not match:
        die(f"unsupported package version '{exver}'")
    return f"v_{match.group(1).replace('.', '_')}_{match.group(2)}"


def extract_migrations_block(source: str) -> str:
    marker = "migrations:"
    start = source.find(marker)
    if start < 0:
        die("current.ts has no migrations block")
    brace = source.find("{", start)
    if brace < 0:
        die("current.ts migrations block is malformed")
    depth = 0
    for index, char in enumerate(source[brace:], brace):
        if char == "{":
            depth += 1
        elif char == "}":
            depth -= 1
            if depth == 0:
                return source[brace : index + 1]
    die("current.ts migrations block is unterminated")
    raise AssertionError


def migrations_are_empty(source: str) -> bool:
    block = extract_migrations_block(source)
    inner = block[1:-1]
    inner = re.sub(r"//.*?$", "", inner, flags=re.M)
    inner = re.sub(r"/\*.*?\*/", "", inner, flags=re.S)
    if not inner.strip():
        return True
    if "other:" in inner or "await " in inner:
        return False
    # Empty stubs such as `up: async () => {}` perform no data conversion.
    leftover = re.sub(
        r"(up|down)\s*:\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_][\w]*)\s*=>\s*\{\s*\}",
        "",
        inner,
    )
    leftover = re.sub(r"(up|down)\s*:\s*IMPOSSIBLE", "", leftover)
    leftover = leftover.replace(",", "").strip()
    return leftover == ""


def quote_notes(notes: str) -> str:
    return "'" + notes.replace("\\", "\\\\").replace("'", "\\'") + "'"


def write_fresh_current(version: str, notes: str) -> None:
    quoted = quote_notes(notes)
    entries = "".join(f"    {lang}:\n      {quoted},\n" for lang in LANGUAGES)
    CURRENT.write_text(
        "import { VersionInfo } from '@start9labs/start-sdk'\n"
        "\n"
        "export const current = VersionInfo.of({\n"
        f"  version: '{version}:0',\n"
        "  releaseNotes: {\n"
        f"{entries}"
        "  },\n"
        "  migrations: {},\n"
        "})\n",
        encoding="utf-8",
    )


def spin_off_current(exver: str) -> tuple[str, str]:
    filename = historical_filename(exver)
    export_name = historical_export(exver)
    destination = VERSIONS_DIR / filename
    if destination.exists():
        die(f"{destination.relative_to(ROOT)} already exists")
    source = CURRENT.read_text(encoding="utf-8")
    renamed, count = re.subn(
        r"^export const current = ",
        f"export const {export_name} = ",
        source,
        count=1,
        flags=re.M,
    )
    if count != 1:
        die("could not rename the current export")
    destination.write_text(renamed, encoding="utf-8")
    return filename, export_name


def add_historical_to_index(filename: str, export_name: str) -> None:
    source = INDEX.read_text(encoding="utf-8")
    import_line = f"import {{ {export_name} }} from './{filename[:-3]}'\n"
    if import_line not in source:
        imports = list(re.finditer(r"^import .+$", source, flags=re.M))
        if not imports:
            die("versions/index.ts has no imports")
        insert_at = imports[-1].end()
        source = source[:insert_at] + "\n" + import_line.rstrip("\n") + source[insert_at:]

    other_match = re.search(r"other:\s*\[(.*?)\]", source, flags=re.S)
    if not other_match:
        die("versions/index.ts has no other array")
    existing = [
        item.strip()
        for item in other_match.group(1).split(",")
        if item.strip()
    ]
    if export_name not in existing:
        existing.append(export_name)
    replacement = "other: [" + ", ".join(existing) + "]"
    source = source[: other_match.start()] + replacement + source[other_match.end() :]
    INDEX.write_text(source, encoding="utf-8")


def bump_in_place(version: str, notes: str) -> None:
    source = CURRENT.read_text(encoding="utf-8")
    updated, count = CURRENT_VERSION_RE.subn(
        f"  version: '{version}:0',",
        source,
        count=1,
    )
    if count != 1:
        die("could not set current.ts version")
    block = re.search(r"releaseNotes: \{\n(.*?)\n  \},", updated, flags=re.S)
    if not block:
        die("could not find current.ts release notes")
    quoted = quote_notes(notes)
    replaced = block.group(1)
    for lang in LANGUAGES:
        replaced, notes_count = re.subn(
            rf"^(    {lang}:\s*){STRING_RE}",
            lambda match: match.group(1) + quoted,
            replaced,
            flags=re.M,
        )
        if notes_count != 1:
            die(f"could not set current.ts release notes for {lang}")
    updated = updated[: block.start(1)] + replaced + updated[block.end(1) :]
    CURRENT.write_text(updated, encoding="utf-8")


def update_manifest(version: str, digest: str) -> None:
    source = MANIFEST.read_text(encoding="utf-8")
    updated, count = DOCKER_TAG_RE.subn(
        rf"\1'ghcr.io/henriquesebastiao/downtify:{version}@{digest}'",
        source,
        count=1,
    )
    if count != 1:
        die("could not move the image pin in startos/manifest/index.ts")
    MANIFEST.write_text(updated, encoding="utf-8")


def verify(version: str, digest: str, spun_off: str | None) -> None:
    manifest = MANIFEST.read_text(encoding="utf-8")
    current = CURRENT.read_text(encoding="utf-8")
    index = INDEX.read_text(encoding="utf-8")
    pin = f"ghcr.io/henriquesebastiao/downtify:{version}@{digest}"
    if pin not in manifest:
        die("manifest pin was not updated")
    if f"version: '{version}:0'" not in current:
        die("current.ts version was not updated")
    if "export const current = " not in current:
        die("current.ts lost the current export")
    if spun_off:
        historical = VERSIONS_DIR / spun_off
        if not historical.is_file():
            die(f"missing historical version file {spun_off}")
        version_match = CURRENT_VERSION_RE.search(historical.read_text(encoding="utf-8"))
        if not version_match:
            die(f"could not read version from {spun_off}")
        export_name = historical_export(version_match.group(1))
        if export_name not in index:
            die(f"versions/index.ts does not list {export_name}")
        if "migrations: {}" not in current:
            die("new current.ts still carries the outgoing migration")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--version", required=True)
    parser.add_argument("--digest", required=True)
    parser.add_argument("--notes", required=True)
    args = parser.parse_args()

    if not UPSTREAM_RE.fullmatch(args.version):
        die(f"unexpected upstream version '{args.version}'")
    if not DIGEST_RE.fullmatch(args.digest):
        die(f"unexpected digest '{args.digest}'")

    current_src = CURRENT.read_text(encoding="utf-8")
    version_match = CURRENT_VERSION_RE.search(current_src)
    if not version_match:
        die("could not read current.ts version")
    outgoing = version_match.group(1)
    if not EXVER_RE.fullmatch(outgoing):
        die(f"unsupported package version '{outgoing}'")

    update_manifest(args.version, args.digest)

    spun_off = None
    if migrations_are_empty(current_src):
        bump_in_place(args.version, args.notes)
    else:
        filename, export_name = spin_off_current(outgoing)
        add_historical_to_index(filename, export_name)
        write_fresh_current(args.version, args.notes)
        spun_off = filename

    verify(args.version, args.digest, spun_off)
    action = f"spun off {outgoing} to {spun_off}" if spun_off else "bumped current.ts in place"
    print(f"Updated Downtify to {args.version} ({action})")


if __name__ == "__main__":
    main()
