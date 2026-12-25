"""Compute canonical car leaderboard rankings from all mapped Bayview races and driver profiles.

Can be executed standalone (updates RACE_TRACKER/cars_ranking.json and
wotan_website/data/country_car_rankings.json) or imported by placar_uploader.py
for real-time updates on every tracker commit.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

ROOT = Path(__file__).resolve().parent
TRACKER_DIR = ROOT / "RACE_TRACKER"
WEBSITE_DATA_DIR = ROOT / "wotan_website" / "data"
DRIVER_PROFILES_PATH = WEBSITE_DATA_DIR / "driver_profiles.json"
EXCOMMUNICADO_PATH = WEBSITE_DATA_DIR / "excommunicado.json"
COUNTRY_CAR_RANKINGS_PATH = WEBSITE_DATA_DIR / "country_car_rankings.json"
CARS_RANKING_PATH = TRACKER_DIR / "cars_ranking.json"

_CAR_ALIAS_MAP: dict[str, str] = {
    "corolla": "Toyota Corolla AE86",
    "corolla ae86": "Toyota Corolla AE86",
    "ae86": "Toyota Corolla AE86",
    "toyota corolla": "Toyota Corolla AE86",
    "toyota corolla ae86": "Toyota Corolla AE86",
    "toyota corolla gts": "Toyota Corolla AE86",
    "350z": "Nissan 350Z",
    "nissan 350z": "Nissan 350Z",
    "240sx": "Nissan 240SX",
    "nissan 240sx": "Nissan 240SX",
    "skyline": "Nissan Skyline GT-R R34",
    "skyline gt-r": "Nissan Skyline GT-R R34",
    "skyline gtr": "Nissan Skyline GT-R R34",
    "r34": "Nissan Skyline GT-R R34",
    "nissan skyline gt-r": "Nissan Skyline GT-R R34",
    "nissan skyline gt-r r34": "Nissan Skyline GT-R R34",
    "nissan skyline gtr r34": "Nissan Skyline GT-R R34",
    "rx-7": "Mazda RX-7",
    "rx7": "Mazda RX-7",
    "mazda rx-7": "Mazda RX-7",
    "mazda rx7": "Mazda RX-7",
    "rx-8": "Mazda RX-8",
    "rx8": "Mazda RX-8",
    "mazda rx-8": "Mazda RX-8",
    "mazda rx8": "Mazda RX-8",
    "celica": "Toyota Celica GT-S",
    "celica gt-s": "Toyota Celica GT-S",
    "toyota celica gt-s": "Toyota Celica GT-S",
    "civic": "Honda Civic Si",
    "civic si": "Honda Civic Si",
    "honda civic si": "Honda Civic Si",
    "rsx": "Acura RSX Type-S",
    "rsx type-s": "Acura RSX Type-S",
    "acura rsx type-s": "Acura RSX Type-S",
    "supra": "Toyota Supra",
    "toyota supra": "Toyota Supra",
    "mustang": "Ford Mustang GT",
    "mustang gt": "Ford Mustang GT",
    "ford mustang gt": "Ford Mustang GT",
    "evo": "Mitsubishi Lancer Evolution VIII",
    "evo viii": "Mitsubishi Lancer Evolution VIII",
    "lancer": "Mitsubishi Lancer Evolution VIII",
    "lancer evo viii": "Mitsubishi Lancer Evolution VIII",
    "lancer evolution viii": "Mitsubishi Lancer Evolution VIII",
    "mitsubishi lancer evolution viii": "Mitsubishi Lancer Evolution VIII",
    "corsa": "Vauxhall / Opel Corsa",
    "opel corsa": "Vauxhall / Opel Corsa",
    "vauxhall corsa": "Vauxhall / Opel Corsa",
    "vauxhall / opel corsa": "Vauxhall / Opel Corsa",
    "miata": "Mazda MX-5 Miata",
    "mx-5": "Mazda MX-5 Miata",
    "mx-5 miata": "Mazda MX-5 Miata",
    "mazda mx-5 miata": "Mazda MX-5 Miata",
    "wrx sti": "Subaru Impreza WRX STI",
    "impreza": "Subaru Impreza WRX STI",
    "impreza wrx sti": "Subaru Impreza WRX STI",
    "subaru impreza wrx sti": "Subaru Impreza WRX STI",
    "eclipse": "Mitsubishi Eclipse GSX",
    "eclipse gsx": "Mitsubishi Eclipse GSX",
    "mitsubishi eclipse gsx": "Mitsubishi Eclipse GSX",
    "3000gt": "Mitsubishi 3000GT VR-4",
    "3000gt vr-4": "Mitsubishi 3000GT VR-4",
    "mitsubishi 3000gt vr-4": "Mitsubishi 3000GT VR-4",
    "is 300": "Lexus IS 300",
    "is300": "Lexus IS 300",
    "lexus is 300": "Lexus IS 300",
    "206": "Peugeot 206",
    "peugeot 206": "Peugeot 206",
    "peugot": "Peugeot 206",
    "106": "Peugeot 106",
    "peugeot 106": "Peugeot 106",
    "focus": "Ford Focus ZX3",
    "focus zx3": "Ford Focus ZX3",
    "ford focus": "Ford Focus ZX3",
    "ford focus zx3": "Ford Focus ZX3",
    "tiburon": "Hyundai Tiburon GT",
    "tiburon gt": "Hyundai Tiburon GT",
    "hyundai": "Hyundai Tiburon GT",
    "hyundai tiburon": "Hyundai Tiburon GT",
    "hyundai tiburon gt": "Hyundai Tiburon GT",
    "sentra": "Nissan Sentra SE-R Spec-V",
    "nissan sentra": "Nissan Sentra SE-R Spec-V",
    "nissan sentra se-r spec-v": "Nissan Sentra SE-R Spec-V",
    "nissan sentra se-r spec v": "Nissan Sentra SE-R Spec-V",
    "toyota celica": "Toyota Celica GT-S",
    "celica": "Toyota Celica GT-S",
    "celica gt-s": "Toyota Celica GT-S",
    "toyota celica gt-s": "Toyota Celica GT-S",
    "civic": "Honda Civic Si",
    "honda civic": "Honda Civic Si",
    "civic si": "Honda Civic Si",
    "honda civic si": "Honda Civic Si",
    "lexus is 300": "Lexus IS 300",
    "is 300": "Lexus IS 300",
    "is300": "Lexus IS 300",
    "lexus is300": "Lexus IS 300",
    "golf": "Volkswagen Golf GTI",
    "volkswagen golf": "Volkswagen Golf GTI",
    "volkswagen golf gti": "Volkswagen Golf GTI",
    "acura rsx": "Acura RSX Type-S",
    "rsx": "Acura RSX Type-S",
    "rsx type-s": "Acura RSX Type-S",
    "acura rsx type-s": "Acura RSX Type-S",
    "acura rsx type s": "Acura RSX Type-S",
    "hummer": "Hummer H2",
    "hummer h2": "Hummer H2",
    "navigator": "Lincoln Navigator",
    "lincoln navigator": "Lincoln Navigator",
    "g35": "Infiniti G35",
    "infiniti g35": "Infiniti G35",
    "pontiac gto": "Pontiac GTO",
    "gto": "Pontiac GTO",
    "s2000": "Honda S2000",
    "honda s2000": "Honda S2000",
    "integra": "Acura Integra Type-R",
    "acura integra type r": "Acura Integra Type-R",
    "acura integra type-r": "Acura Integra Type-R",
    "impreza 2.5 rs": "Subaru Impreza 2.5 RS",
    "subaru impreza 2.5 rs": "Subaru Impreza 2.5 RS",
    "lancer es": "Mitsubishi Lancer ES",
    "mitsubishi lancer es": "Mitsubishi Lancer ES",
    "dodge neon": "Dodge Neon",
    "neon": "Dodge Neon",
    "nissan skyline": "Nissan Skyline GT-R R34",
    "tt": "Audi TT",
    "audi tt": "Audi TT",
    "a3": "Audi A3",
    "audi a3": "Audi A3",
    "escalade": "Cadillac Escalade",
    "cadillac escalade": "Cadillac Escalade",
}


def normalize_car_name(raw: object) -> str:
    clean = " ".join(str(raw or "").strip().split())
    if not clean:
        return ""
    key = clean.casefold()
    if key in _CAR_ALIAS_MAP:
        return _CAR_ALIAS_MAP[key]
    compact = re.sub(r"[^a-z0-9]+", " ", key).strip()
    if compact in _CAR_ALIAS_MAP:
        return _CAR_ALIAS_MAP[compact]
    return clean


def _parse_abs_ms(text: object) -> int:
    s = str(text or "").strip()
    if not s or s.startswith("+"):
        return 0
    m = re.match(r"^(\d+):(\d{2}(?:\.\d+)?)$", s)
    if m:
        return int(round((int(m.group(1)) * 60.0 + float(m.group(2))) * 1000.0))
    m_sec = re.match(r"^(\d+(?:\.\d+)?)$", s)
    if m_sec:
        return int(round(float(m_sec.group(1)) * 1000.0))
    return 0


def _parse_gap_ms(text: object) -> int:
    s = str(text or "").strip()
    if not s.startswith("+"):
        return 0
    return _parse_abs_ms(s[1:].strip())


def _format_race_ms(ms: int) -> str:
    if not ms or ms <= 0:
        return ""
    total_cs = max(0, int(round(ms / 10.0)))
    mins = total_cs // 6000
    rem_cs = total_cs % 6000
    secs = rem_cs // 100
    cs = rem_cs % 100
    return f"{mins}:{secs:02d}.{cs:02d}"


_EXCOM_CACHE: tuple[int, set[str], set[str]] | None = None


def _load_excommunicado_keys() -> tuple[set[str], set[str]]:
    global _EXCOM_CACHE
    try:
        st = EXCOMMUNICADO_PATH.stat()
        stamp = st.st_mtime_ns
    except OSError:
        return set(), set()
    if _EXCOM_CACHE and _EXCOM_CACHE[0] == stamp:
        return _EXCOM_CACHE[1], _EXCOM_CACHE[2]
    exact_keys: set[str] = set()
    flat_keys: set[str] = set()
    try:
        doc = json.loads(EXCOMMUNICADO_PATH.read_text("utf-8"))
        for nk in doc.get("nicknames") or []:
            s = str(nk or "").strip().casefold()
            if s:
                exact_keys.add(s)
        for rule in doc.get("rules") or []:
            if not isinstance(rule, dict):
                continue
            for field in (rule.get("exact") or []):
                s = str(field or "").strip().casefold()
                if s:
                    exact_keys.add(s)
                    flat = re.sub(r"[^a-z0-9]+", "", s)
                    if flat:
                        flat_keys.add(flat)
            lbl = str(rule.get("label") or "").strip().casefold()
            if lbl:
                exact_keys.add(lbl)
                flat = re.sub(r"[^a-z0-9]+", "", lbl)
                if flat:
                    flat_keys.add(flat)
    except Exception:
        pass
    _EXCOM_CACHE = (stamp, exact_keys, flat_keys)
    return exact_keys, flat_keys


def _default_is_banned(name: str) -> bool:
    clean = str(name or "").strip()
    key = clean.casefold()
    if not key or key in {"censored", "unknown"} or "[banned]" in key:
        return True
    exact_keys, flat_keys = _load_excommunicado_keys()
    if key in exact_keys:
        return True
    flat = re.sub(r"[^a-z0-9]+", "", key)
    if flat and flat in flat_keys:
        return True
    try:
        opt_dir = str(ROOT.parent / "line_killer_final")
        if opt_dir not in sys.path:
            sys.path.insert(0, opt_dir)
        from placar_sanitizer import is_banned_nickname
        return bool(is_banned_nickname(clean))
    except Exception:
        return False


def compute_car_rankings(
    overall_ranking: list[dict[str, Any]],
    history_races: list[dict[str, Any]],
    profiles_by_nick: dict[str, dict[str, Any]],
    *,
    total_races: int = 0,
    updated_ms: int | None = None,
    is_banned_fn: Callable[[str], bool] | None = None,
) -> dict[str, Any]:
    """Build canonical car ranking payload from mapped driver profiles and full race history."""
    is_banned = is_banned_fn or _default_is_banned
    ts_ms = int(updated_ms if updated_ms is not None else time.time() * 1000)

    # Normalize profiles lookup by casefolded nickname
    prof_map: dict[str, dict[str, Any]] = {}
    for k, v in (profiles_by_nick or {}).items():
        if not isinstance(v, dict):
            continue
        nick = str(v.get("nickname") or k or "").strip()
        key = nick.casefold()
        if not key or is_banned(nick):
            continue
        prof_map[key] = v

    # Aggregate lifetime wins + overall best time per driver
    driver_stats: dict[str, dict[str, Any]] = {}
    overall_total_wins = 0
    for row in overall_ranking or []:
        if not isinstance(row, dict):
            continue
        nick = str(row.get("winner") or "").strip()
        if not nick or is_banned(nick):
            continue
        key = nick.casefold()
        wins = max(0, int(row.get("wins") or 0))
        overall_total_wins += wins
        bt_str = str(row.get("bestTime") or "").strip()
        bt_ms = _parse_abs_ms(bt_str)
        st = driver_stats.setdefault(
            key,
            {
                "nickname": nick,
                "wins": 0,
                "bestMs": 0,
                "bestTime": "",
                "bestRaceNumber": 0,
                "races": 0,
            },
        )
        st["nickname"] = nick
        st["wins"] = max(st["wins"], wins)
        if bt_ms > 0 and (st["bestMs"] == 0 or bt_ms < st["bestMs"]):
            st["bestMs"] = bt_ms
            st["bestTime"] = _format_race_ms(bt_ms)
            st["bestRaceNumber"] = int(row.get("lastRaceNumber") or 0)

    # Scan every race for exact fastest finish times and per-car dynamic stats
    seen_race_ids: set[str] = set()
    race_car_stats: dict[tuple[str, str], dict[str, Any]] = {}
    observed_wins_by_driver: dict[str, int] = {}
    observed_car_by_driver: dict[str, str] = {}
    for race in sorted(
        (r for r in (history_races or []) if isinstance(r, dict)),
        key=lambda r: (int(r.get("finishedAt") or 0), int(r.get("raceNumber") or 0)),
    ):
        if race.get("final") is False:
            continue
        rid = str(race.get("id") or "").strip()
        if rid:
            if rid in seen_race_ids:
                continue
            seen_race_ids.add(rid)
        rnum = int(race.get("raceNumber") or race.get("number") or 0)
        winner_ms = _parse_abs_ms(race.get("winnerTime"))
        for player in race.get("players") or []:
            if not isinstance(player, dict) or player.get("censored") or player.get("banned"):
                continue
            nick = str(player.get("name") or player.get("nickname") or "").strip()
            if not nick or is_banned(nick):
                continue
            key = nick.casefold()
            race_car = normalize_car_name(player.get("car"))
            if key not in prof_map and not race_car:
                continue
            raw_time = str(player.get("time") or "").strip()
            pos = str(player.get("pos") or "").strip()
            is_win = pos.isdigit() and int(pos) == 1
            abs_ms = _parse_abs_ms(raw_time)
            if not abs_ms and winner_ms:
                gap_ms = _parse_gap_ms(player.get("gap")) or _parse_gap_ms(raw_time)
                if gap_ms:
                    abs_ms = winner_ms + gap_ms
            st = driver_stats.setdefault(
                key,
                {
                    "nickname": nick,
                    "wins": 0,
                    "bestMs": 0,
                    "bestTime": "",
                    "bestRaceNumber": 0,
                    "races": 0,
                },
            )
            st["races"] += 1
            if pos.isdigit() and abs_ms > 0 and (st["bestMs"] == 0 or abs_ms < st["bestMs"]):
                st["bestMs"] = abs_ms
                st["bestTime"] = _format_race_ms(abs_ms)
                st["bestRaceNumber"] = rnum
            if race_car:
                observed_car_by_driver[key] = race_car
                if is_win:
                    observed_wins_by_driver[key] = observed_wins_by_driver.get(key, 0) + 1
                rc_entry = race_car_stats.setdefault(
                    (key, race_car.casefold()),
                    {
                        "car": race_car,
                        "nickname": nick,
                        "wins": 0,
                        "races": 0,
                        "bestMs": 0,
                        "bestTime": "",
                        "bestRaceNumber": 0,
                    },
                )
                rc_entry["nickname"] = nick
                rc_entry["races"] += 1
                rc_entry["wins"] += int(is_win)
                if pos.isdigit() and abs_ms > 0 and (rc_entry["bestMs"] == 0 or abs_ms < rc_entry["bestMs"]):
                    rc_entry["bestMs"] = abs_ms
                    rc_entry["bestTime"] = _format_race_ms(abs_ms)
                    rc_entry["bestRaceNumber"] = rnum

    # Group drivers dynamically by race-observed car + remaining profile fallback wins
    cars_acc: dict[str, dict[str, Any]] = {}
    total_mapped_wins = 0
    known_drivers = 0
    driver_seen_global: set[str] = set()

    def _credit_car_bucket(
        car_name: str,
        key: str,
        nick: str,
        wins: int,
        races_cnt: int,
        best_ms: int,
        best_time: str,
        best_rnum: int,
        country: str,
        country_code: str,
    ) -> None:
        nonlocal total_mapped_wins, known_drivers
        total_mapped_wins += wins
        if key not in driver_seen_global:
            driver_seen_global.add(key)
            known_drivers += 1
        entry = cars_acc.setdefault(
            car_name.casefold(),
            {
                "car": car_name,
                "wins": 0,
                "driverCount": 0,
                "bestMs": 0,
                "bestTime": "",
                "recordHolder": "",
                "recordHolderCountry": "",
                "recordHolderCountryCode": "",
                "recordRaceNumber": 0,
                "drivers": {},
            },
        )
        entry["wins"] += wins
        drv = entry["drivers"].get(key)
        if drv is None:
            entry["driverCount"] += 1
            drv = {
                "nickname": nick,
                "wins": wins,
                "time": best_time,
                "bestMs": best_ms,
                "country": country,
                "countryCode": country_code,
                "races": races_cnt,
            }
            entry["drivers"][key] = drv
        else:
            drv["wins"] += wins
            drv["races"] += races_cnt
            if best_ms > 0 and (drv["bestMs"] == 0 or best_ms < drv["bestMs"]):
                drv["bestMs"] = best_ms
                drv["time"] = best_time
        if best_ms > 0 and (entry["bestMs"] == 0 or best_ms < entry["bestMs"]):
            entry["bestMs"] = best_ms
            entry["bestTime"] = best_time
            entry["recordHolder"] = nick
            entry["recordHolderCountry"] = country
            entry["recordHolderCountryCode"] = country_code
            entry["recordRaceNumber"] = int(best_rnum or 0)

    # First credit exact per-race car observations
    for (key, _car_cf), rc in race_car_stats.items():
        prof = prof_map.get(key) or {}
        country = str(prof.get("nationality") or "").strip()
        country_code = str(prof.get("countryCode") or "").strip().lower()
        _credit_car_bucket(
            rc["car"],
            key,
            rc["nickname"],
            int(rc["wins"] or 0),
            int(rc["races"] or 0),
            int(rc["bestMs"] or 0),
            str(rc["bestTime"] or ""),
            int(rc["bestRaceNumber"] or 0),
            country,
            country_code,
        )

    # Then credit pre-update / gap fallback wins to the profile's static car (only remaining balance)
    for key, prof in prof_map.items():
        car_name = normalize_car_name(prof.get("car"))
        if not car_name:
            continue
        st = driver_stats.get(key)
        if not st or (st["wins"] <= 0 and st["races"] <= 0):
            continue
        rem_wins = max(0, int(st["wins"] or 0) - int(observed_wins_by_driver.get(key, 0)))
        has_any_race_car = any(k == key for (k, _) in race_car_stats.keys())
        if rem_wins <= 0 and has_any_race_car:
            continue
        country = str(prof.get("nationality") or "").strip()
        country_code = str(prof.get("countryCode") or "").strip().lower()
        nick = str(prof.get("nickname") or st["nickname"]).strip()
        fallback_best_ms = 0 if has_any_race_car else int(st["bestMs"] or 0)
        fallback_best_time = "" if has_any_race_car else str(st["bestTime"] or "")
        fallback_best_rnum = 0 if has_any_race_car else int(st["bestRaceNumber"] or 0)
        _credit_car_bucket(
            car_name,
            key,
            nick,
            rem_wins,
            0 if has_any_race_car else int(st["races"] or 0),
            fallback_best_ms,
            fallback_best_time,
            fallback_best_rnum,
            country,
            country_code,
        )

    denom = max(int(total_races or 0), overall_total_wins, total_mapped_wins, 1)
    ranking_out: list[dict[str, Any]] = []
    for entry in cars_acc.values():
        dc = int(entry["driverCount"] or 0)
        wins = int(entry["wins"] or 0)
        drv_list = list(entry["drivers"].values())
        top_wins = sorted(
            (d for d in drv_list if d["wins"] > 0),
            key=lambda d: (-d["wins"], d["bestMs"] or 10**12, d["nickname"].casefold()),
        )[:10]
        top_times = sorted(
            (d for d in drv_list if d["bestMs"] > 0),
            key=lambda d: (d["bestMs"], -d["wins"], d["nickname"].casefold()),
        )[:10]
        ranking_out.append(
            {
                "car": entry["car"],
                "wins": wins,
                "totalWins": wins,
                "winSharePct": round((wins / denom) * 100.0, 1),
                "driverCount": dc,
                "winsPerDriver": round(wins / dc, 2) if dc > 0 else 0.0,
                "bestTime": entry["bestTime"],
                "bestTimeMs": entry["bestMs"],
                "bestDriver": entry["recordHolder"],
                "recordHolder": entry["recordHolder"],
                "recordHolderCountry": entry["recordHolderCountry"],
                "recordHolderCountryCode": entry["recordHolderCountryCode"],
                "recordRaceNumber": entry["recordRaceNumber"],
                "topWins": [
                    {
                        "nickname": d["nickname"],
                        "time": d["time"],
                        "wins": d["wins"],
                        "country": d["country"],
                        "countryCode": d["countryCode"],
                    }
                    for d in top_wins
                ],
                "topTimes": [
                    {
                        "nickname": d["nickname"],
                        "time": d["time"],
                        "wins": d["wins"],
                        "country": d["country"],
                        "countryCode": d["countryCode"],
                    }
                    for d in top_times
                ],
            }
        )

    ranking_out.sort(
        key=lambda r: (
            -int(r["wins"] or 0),
            int(r["bestTimeMs"] or 0) or 10**12,
            -int(r["driverCount"] or 0),
            str(r["car"]).casefold(),
        )
    )
    for idx, row in enumerate(ranking_out, start=1):
        row["rank"] = idx

    return {
        "version": 1,
        "table": "cars",
        "updatedAt": ts_ms,
        "totalRaces": int(total_races or denom),
        "totalMappedWins": total_mapped_wins,
        "knownDrivers": known_drivers,
        "ranking": ranking_out,
    }


def _atomic_write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_bytes(raw)
    os.replace(tmp, path)


def _decode_archive_races(path: Path) -> list[dict[str, Any]]:
    if not path.is_file():
        return []
    opt_dir = str(ROOT.parent / "line_killer_final")
    if opt_dir not in sys.path:
        sys.path.insert(0, opt_dir)
    from placar_optimizer import decode_v2_races
    doc = json.loads(path.read_text("utf-8"))
    if isinstance(doc, dict) and doc.get("v") == 2:
        return decode_v2_races(doc)
    return list(doc.get("races") or []) if isinstance(doc, dict) else []


def main() -> int:
    parser = argparse.ArgumentParser(description="Recalcula ranking de carros baseado em todas as corridas mapeadas.")
    parser.add_argument("--dry-run", action="store_true", help="Apenas exibe o resultado sem gravar arquivos.")
    args = parser.parse_args()

    overall_doc = json.loads((TRACKER_DIR / "overall.json").read_text("utf-8"))
    profiles_doc = json.loads(DRIVER_PROFILES_PATH.read_text("utf-8"))
    profiles = profiles_doc.get("profiles") if isinstance(profiles_doc, dict) else {}

    history: list[dict[str, Any]] = []
    history.extend(_decode_archive_races(TRACKER_DIR / "archive.json"))
    cur_path = TRACKER_DIR / "current.json"
    if cur_path.is_file():
        history.extend(_decode_archive_races(cur_path))

    payload = compute_car_rankings(
        overall_doc.get("ranking") or [],
        history,
        profiles or {},
        total_races=int(overall_doc.get("totalRaces") or 0),
    )

    print(
        f"CARS_RANKING cars={len(payload['ranking'])} totalRaces={payload['totalRaces']} "
        f"mappedWins={payload['totalMappedWins']} knownDrivers={payload['knownDrivers']}"
    )
    for row in payload["ranking"][:12]:
        print(
            f"  #{row['rank']:2d} {row['car']:<32s} wins={row['wins']:4d} ({row['winSharePct']:4.1f}%) "
            f"drivers={row['driverCount']:2d} avg={row['winsPerDriver']:5.2f} "
            f"best={row['bestTime'] or '--':<8s} holder={row['recordHolder'] or '--'}"
        )

    if args.dry_run:
        return 0

    _atomic_write_json(CARS_RANKING_PATH, payload)
    cars_dir = TRACKER_DIR / "cars"
    if cars_dir.is_dir():
        for car_file in sorted(cars_dir.glob("*.json")):
            if car_file.name == "index.json":
                continue
            try:
                cdoc = json.loads(car_file.read_text("utf-8"))
                raw_drv = list(cdoc.get("drivers") or []) if isinstance(cdoc, dict) else []
                clean_drv = [d for d in raw_drv if isinstance(d, dict) and not _default_is_banned(str(d.get("nickname") or ""))]
                if len(clean_drv) != len(raw_drv):
                    cdoc["drivers"] = clean_drv
                    _atomic_write_json(car_file, cdoc)
            except Exception:
                pass
    if COUNTRY_CAR_RANKINGS_PATH.is_file():
        ccr = json.loads(COUNTRY_CAR_RANKINGS_PATH.read_text("utf-8"))
    else:
        ccr = {"schemaVersion": 1, "countries": [], "cars": []}
    ccr["generatedAt"] = datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    ccr["cars"] = payload["ranking"]
    clean_countries = []
    for c in ccr.get("countries") or []:
        if not isinstance(c, dict):
            continue
        raw_tw = list(c.get("topWins") or [])
        raw_tt = list(c.get("topTimes") or [])
        removed_wins = sum(int(r.get("wins") or 0) for r in raw_tw if isinstance(r, dict) and _default_is_banned(str(r.get("nickname") or "")))
        tw = [r for r in raw_tw if isinstance(r, dict) and not _default_is_banned(str(r.get("nickname") or ""))]
        tt = [r for r in raw_tt if isinstance(r, dict) and not _default_is_banned(str(r.get("nickname") or ""))]
        if removed_wins or len(tw) != len(raw_tw) or len(tt) != len(raw_tt):
            c = dict(c)
            c["topWins"] = tw
            c["topTimes"] = tt
            c["totalWins"] = max(0, int(c.get("totalWins") or 0) - removed_wins)
            c["driverCount"] = max(len(tw), 0)
            if _default_is_banned(str(c.get("bestDriver") or "")):
                if tt:
                    c["bestDriver"] = tt[0].get("nickname", "")
                    c["bestTime"] = tt[0].get("time", "")
                    c["bestCar"] = tt[0].get("car", "")
                    c["fastestCar"] = tt[0].get("car", "")
                elif tw:
                    c["bestDriver"] = tw[0].get("nickname", "")
                    c["bestTime"] = tw[0].get("bestTime", "")
                    c["bestCar"] = tw[0].get("car", "")
                    c["fastestCar"] = tw[0].get("car", "")
                else:
                    c["bestDriver"] = ""
                    c["bestTime"] = ""
                    c["bestCar"] = ""
                    c["fastestCar"] = ""
        clean_countries.append(c)
    clean_countries.sort(key=lambda r: (-int(r.get("totalWins") or 0), str(r.get("country") or "").casefold()))
    for idx, row in enumerate(clean_countries, start=1):
        row["rank"] = idx
    ccr["countries"] = clean_countries
    _atomic_write_json(COUNTRY_CAR_RANKINGS_PATH, ccr)
    print(f"WROTE {CARS_RANKING_PATH} ({CARS_RANKING_PATH.stat().st_size}B)")
    print(f"WROTE {COUNTRY_CAR_RANKINGS_PATH} ({COUNTRY_CAR_RANKINGS_PATH.stat().st_size}B)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
