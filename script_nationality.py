#!/usr/bin/env python3
"""Edit one driver's nationality and publish the profile update to GitHub."""

from __future__ import annotations

import argparse
import base64
import getpass
import hashlib
import hmac
import json
import os
import sys
import secrets
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from script_ban import GITHUB_BRANCH, GITHUB_REPO, github_api, resolve_github_token


ROOT = Path(__file__).resolve().parent
COUNTRY_FILE = ROOT / "country_codes.txt"


def country_codes() -> dict[str, tuple[str, str]]:
    result: dict[str, tuple[str, str]] = {}
    for line in COUNTRY_FILE.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        try:
            code, name = line.split("\t", 1)
        except ValueError as exc:
            raise RuntimeError(f"Linha inválida em {COUNTRY_FILE.name}: {line!r}") from exc
        result[code.strip().casefold()] = (code.strip().casefold(), name.strip())
    if not result:
        raise RuntimeError(f"Nenhum país foi carregado de {COUNTRY_FILE}")
    return result


def read_blob(token: str, sha: str) -> bytes:
    payload = github_api(token, f"git/blobs/{sha}")
    if payload.get("encoding") != "base64":
        raise RuntimeError("O GitHub retornou uma codificação inesperada para o arquivo.")
    return base64.b64decode("".join(str(payload.get("content", "")).split()))


def current_profile(token: str, nickname: str) -> tuple[str, str, dict[str, Any], str, dict[str, Any] | None]:
    ref = github_api(token, f"git/ref/heads/{GITHUB_BRANCH}")
    parent = str((ref.get("object") or {}).get("sha") or "")
    if not parent:
        raise RuntimeError("O GitHub não retornou o commit atual do main.")
    commit = github_api(token, f"git/commits/{parent}")
    base_tree = str((commit.get("tree") or {}).get("sha") or "")
    if not base_tree:
        raise RuntimeError("O GitHub não retornou a árvore atual do main.")
    tree_data = github_api(token, f"git/trees/{base_tree}?recursive=1")
    if tree_data.get("truncated"):
        raise RuntimeError("A árvore do main veio truncada; parei para evitar uma busca parcial.")
    tree = {str(item.get("path")): str(item.get("sha")) for item in tree_data.get("tree", []) if item.get("type") == "blob"}
    index_sha = tree.get("RACE_TRACKER/drivers/index.json")
    if not index_sha:
        raise RuntimeError("Não encontrei RACE_TRACKER/drivers/index.json no main.")
    index = json.loads(read_blob(token, index_sha).decode("utf-8-sig"))
    matches = [row for row in index.get("drivers", []) if isinstance(row, dict) and str(row.get("nickname", "")).strip().casefold() == nickname.casefold()]
    if not matches:
        raise ValueError(f"Jogador não encontrado com esse nick exato: {nickname!r}")
    if len(matches) != 1:
        raise ValueError(f"Há mais de um perfil correspondente a {nickname!r}; parei para evitar alterar a conta errada.")
    row = matches[0]
    profile_path = str(row.get("profile") or f"RACE_TRACKER/drivers/{row.get('slug', '')}/profile.json")
    profile_sha = tree.get(profile_path)
    if not profile_sha:
        raise RuntimeError(f"Perfil não encontrado no main: {profile_path}")
    profile = json.loads(read_blob(token, profile_sha).decode("utf-8-sig"))
    if not isinstance(profile, dict):
        raise RuntimeError("O perfil do jogador não contém um objeto JSON válido.")
    public_sha = tree.get("wotan_website/data/driver_profiles.json")
    public_data = json.loads(read_blob(token, public_sha).decode("utf-8-sig")) if public_sha else None
    return parent, base_tree, profile, profile_path, public_data


def build_updates(profile_path: str, profile: dict[str, Any], nickname: str, country_code: str, nationality: str, public_data: dict[str, Any] | None) -> dict[str, bytes]:
    updates = {
        profile_path: (json.dumps(profile, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
    }
    # The public live winner/table reads this generated profile map, not the
    # per-driver tracker JSON. Update both files in the same atomic commit.
    public_path = "wotan_website/data/driver_profiles.json"
    profiles = public_data.get("profiles") if isinstance(public_data, dict) else None
    if isinstance(profiles, dict):
        matching = [key for key, value in profiles.items() if isinstance(value, dict) and str(value.get("nickname", "")).strip().casefold() == nickname.casefold()]
        if len(matching) > 1:
            raise RuntimeError(f"Há perfis públicos duplicados para {nickname!r}; parei para evitar uma atualização ambígua.")
        if matching:
            entry = profiles[matching[0]]
            entry["nationality"] = nationality
            entry["countryCode"] = country_code
            entry["updatedAt"] = datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace(