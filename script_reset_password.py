#!/usr/bin/env python3
"""Generate a first-login/password-reset code through the Pilot Vault API."""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path


APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbz_0RRAwsRq3jG3UlBWY3poXK7LUMGs9nHGmEaozK_zJtQ6xe5ByP2-VlBMI7mhOho7Yw/exec"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"


def clasp_access_token() -> str:
    credential_file = Path.home() / ".clasprc.json"
    try:
        credentials = json.loads(credential_file.read_text(encoding="utf-8"))
        account = credentials["tokens"]["default"]
        form = urllib.parse.urlencode({
            "client_id": account["client_id"],
            "client_secret": account["client_secret"],
            "refresh_token": account["refresh_token"],
            "grant_type": "refresh_token",
        }).encode("ascii")
    except (OSError, KeyError, TypeError, json.JSONDecodeError) as exc:
        raise RuntimeError("Não encontrei a autenticação local do clasp. Entre uma vez com `clasp login` na conta wotanrace@gmail.com.") from exc

    request = urllib.request.Request(
        GOOGLE_TOKEN_URL,
        data=form,
        method="POST",
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            result = json.loads(response.read().decode("utf-8"))
    except (OSError, urllib.error.URLError, json.JSONDecodeError) as exc:
        raise RuntimeError(f"Não foi possível renovar a autenticação do clasp: {exc}") from exc
    token = str(result.get("access_token", "")).strip()
    if not token:
        raise RuntimeError("O Google não retornou um token de acesso para o clasp.")
    return token


def main() -> int:
    nickname = (sys.argv[1] if len(sys.argv) > 1 else input("Nickname exato do jogador: ")).strip()
    if len(nickname) < 2:
        print("Nickname inválido.", file=sys.stderr)
        return 1
    endpoint = os.environ.get("WOTAN_APPS_SCRIPT_URL", "").strip() or APPS_SCRIPT_URL
    if not endpoint.startswith("https://script.google.com/macros/s/") or not endpoint.endswith("/exec"):
        print("URL inválida. Use a URL publicada do Apps Script terminada em /exec.", file=sys.stderr)
        return 1
    try:
        access_token = clasp_access_token()
    except RuntimeError as exc:
        print(str(exc), file=sys.stderr)
        return 1

    body = json.dumps({
        "action": "manualGeneratePlayerClaimCode",
        "nickname": nickname,
        "googleAccessToken": access_token,
    }, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    request = urllib.request.Request(endpoint, data=body, method="POST", headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            result = json.loads(response.read().decode("utf-8"))
    except (OSError, urllib.error.URLError, json.JSONDecodeError) as exc:
        print(f"Não foi possível gerar o código: {exc}", file=sys.stderr)
        return 1
    if not result.get("ok") or not result.get("code"):
        print(f"Não foi possível gerar o código: {result.get('error', 'resposta inválida')}", file=sys.stderr)
        return 1
    print(f"Código de primeiro acesso para {result.get('nickname', nickname)}: {result['code']}")
    print("Na tela do site, escolha CODE e informe o nickname e esse código.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
