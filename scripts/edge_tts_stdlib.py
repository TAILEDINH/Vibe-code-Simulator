#!/usr/bin/env python3
"""
Zero-dependency Python 3 stdlib client for Microsoft Edge Neural TTS.

Matches the exact voice (`en-US-ChristopherNeural`), audio format
(`audio-24khz-48kbitrate-mono-mp3`), and `WordBoundary` timestamp metadata
used by `scripts/cinematic_engine.py`, without requiring external pip packages.
"""

from __future__ import annotations

import base64
import json
import os
import secrets
import socket
import ssl
import struct
import uuid
from datetime import datetime as dt
from datetime import timezone as tz
from email.utils import parsedate_to_datetime
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import unquote, urlparse
from xml.sax.saxutils import escape as xml_escape

BASE_HOST = "speech.platform.bing.com"
BASE_PATH = "/consumer/speech/synthesize/readaloud/edge/v1"
TRUSTED_CLIENT_TOKEN = "6A5AA1D4EAFF4E9FB37E23D68491D6F4"
CHROMIUM_FULL_VERSION = "143.0.3650.75"
CHROMIUM_MAJOR_VERSION = CHROMIUM_FULL_VERSION.split(".", maxsplit=1)[0]
SEC_MS_GEC_VERSION = f"2-{CHROMIUM_FULL_VERSION}"

DEFAULT_VOICE = "en-US-ChristopherNeural"
VOICE_FULL_NAME_MAP = {
    "en-US-ChristopherNeural": "Microsoft Server Speech Text to Speech Voice (en-US, ChristopherNeural)",
}

WIN_EPOCH = 11644473600
S_TO_NS = 1e9
TICKS_PER_SECOND = 10_000_000

_SHA256_INITIAL = (
    0x6A09E667,
    0xBB67AE85,
    0x3C6EF372,
    0xA54FF53A,
    0x510E527F,
    0x9B05688C,
    0x1F83D9AB,
    0x5BE0CD19,
)
_SHA256_STATE = (
    0xFD9FBEA2,
    0x91243CE7,
    0xBE499094,
    0xCD2E1E0A,
    0x6C006F49,
    0x04BD35AB,
    0xFEB0A7E4,
    0x03EFFBD2,
)
_SHA256_SCHEDULE = (
    0xEB24BF9E,
    0x1558691F,
    0xA0C09EE2,
    0x0CFA32BA,
    0xA622EE8C,
    0xD1DD9491,
    0xC0DD25A0,
    0xF9E70AB6,
    0xF0C31573,
    0x7058CE4E,
    0x7188E606,
    0x00E5AB33,
    0xD258B060,
    0x72766564,
)
_SHA256_ROUND_CONSTANTS = (
    0x428A2F98, 0x71374491, 0xB5C0FBCF, 0xE9B5DBA5,
    0x3956C25B, 0x59F111F1, 0x923F82A4, 0xAB1C5ED5,
    0xD807AA98, 0x12835B01, 0x243185BE, 0x550C7DC3,
    0x72BE5D74, 0x80DEB1FE, 0x9BDC06A7, 0xC19BF174,
    0xE49B69C1, 0xEFBE4786, 0x0FC19DC6, 0x240CA1CC,
    0x2DE92C6F, 0x4A7484AA, 0x5CB0A9DC, 0x76F988DA,
    0x983E5152, 0xA831C66D, 0xB00327C8, 0xBF597FC7,
    0xC6E00BF3, 0xD5A79147, 0x06CA6351, 0x14292967,
    0x27B70A85, 0x2E1B2138, 0x4D2C6DFC, 0x53380D13,
    0x650A7354, 0x766A0ABB, 0x81C2C92E, 0x92722C85,
    0xA2BFE8A1, 0xA81A664B, 0xC24B8B70, 0xC76C51A3,
    0xD192E819, 0xD6990624, 0xF40E3585, 0x106AA070,
    0x19A4C116, 0x1E376C08, 0x2748774C, 0x34B0BCB5,
    0x391C0CB3, 0x4ED8AA4A, 0x5B9CCA4F, 0x682E6FF3,
    0x748F82EE, 0x78A5636F, 0x84C87814, 0x8CC70208,
    0x90BEFFFA, 0xA4506CEB, 0xBEF9A3F7, 0xC67178F2,
)
_SHA256_ADJUSTMENT = 0xC9DC06A7
_SHA256_BLOCK_CONSTANTS = (
    *_SHA256_ROUND_CONSTANTS[:14],
    _SHA256_ADJUSTMENT,
    *_SHA256_ROUND_CONSTANTS[15:],
)
_SHA256_SIGMA0_ADJUSTMENT = 0x059C0B80
_SHA256_SIGMA1_ADJUSTMENT = 0x000B92C0
_CS64_COEFFICIENTS = (
    (0xE82E91B1, 0xB32700D0),
    (0x44DE24C6, 0x88DFF51D),
    (0x3BEB65BC, 0x29514038),
    (0xC89C5933, 0xB328CBDF),
    (0x8D1EC211, 0xD405B4D5),
    (0x314EF5D5, 0x26E55F3C),
    (0xE92491B1, 0x607801C6),
    (0xF0A5B9D5, 0x82B2C1FB),
    (0x06064CF3, 0xFA51A3DA),
    (0xDA79FA60, 0x207CC464),
    (0xBED20560, 0x3C3C74F3),
    (0x89F9C9F8, 0xD2D14B61),
    (0x35FA38C6, 0xBB04A2C1),
    (0xCB49E3C6, 0xC5626167),
)
_CS64_FACTOR = 0x82893933
_CS64_ADJUSTMENT0 = 0xF2F90B1A
_CS64_ADJUSTMENT1 = 0x0B1A0000
_U32_MASK = 0xFFFFFFFF

_clock_skew_seconds: float = 0.0


def _rol16(value: int) -> int:
    value &= _U32_MASK
    return ((value << 16) | (value >> 16)) & _U32_MASK


def _words_le4_even(data: bytes) -> List[int]:
    padded = data + b"\x00" * ((-len(data)) % 4)
    if not padded:
        return []
    words = list(struct.unpack(f"<{len(padded) // 4}I", padded))
    if len(words) % 2:
        words.append(0)
    return words


def _sigma0(value: int) -> int:
    return ((value >> 7) ^ (value << 25) ^ (value >> 18) ^ (value << 14) ^ (value >> 3)) & _U32_MASK


def _sigma1(value: int) -> int:
    return ((value >> 17) ^ (value << 15) ^ (value >> 19) ^ (value << 13) ^ (value >> 10)) & _U32_MASK


def _sha256_rounds(state: Tuple[int, ...], words: List[int], first_round: int = 0) -> Tuple[int, ...]:
    a, b, c, d, e, f, g, h = state
    mask = _U32_MASK
    constants = _SHA256_BLOCK_CONSTANTS if first_round == 14 else _SHA256_ROUND_CONSTANTS
    for index in range(first_round, 64):
        rot_e = e * 0x100000001
        rot_a = a * 0x100000001
        t1 = (
            h
            + ((rot_e >> 6) ^ (rot_e >> 11) ^ (rot_e >> 25))
            + (g ^ (e & (f ^ g)))
            + constants[index]
            + words[index]
        )
        t2 = ((rot_a >> 2) ^ (rot_a >> 13) ^ (rot_a >> 22)) + ((a & b) | (c & (a | b)))
        a, b, c, d, e, f, g, h = (t1 + t2) & mask, a, b, c, (d + t1) & mask, e, f, g
    return a, b, c, d, e, f, g, h


def _expand_sha256_schedule(words: List[int], first_word: int = 16) -> None:
    mask = _U32_MASK
    for index in range(first_word, 64):
        x, y = words[index - 2], words[index - 15]
        sigma1 = (x >> 17) ^ (x << 15) ^ (x >> 19) ^ (x << 13) ^ (x >> 10)
        sigma0 = (y >> 7) ^ (y << 25) ^ (y >> 18) ^ (y << 14) ^ (y >> 3)
        words.append((sigma1 + words[index - 7] + sigma0 + words[index - 16]) & mask)


@lru_cache(maxsize=4)
def _sha256_init(data: bytes) -> Tuple[int, ...]:
    mask = _U32_MASK
    words = [0] * 14 + [int.from_bytes(data[:3], "big"), int.from_bytes(data[3:7], "big")]
    for index in range(16, 30):
        value = _SHA256_SCHEDULE[index - 16]
        if index - 2 >= 14:
            value += (
                (_sigma1(words[index - 2]) ^ _SHA256_SIGMA1_ADJUSTMENT)
                if index == 16
                else _sigma1(words[index - 2])
            )
        if index - 7 >= 14:
            value += words[index - 7]
        if index - 15 >= 14:
            value += (
                (_sigma0(words[index - 15]) ^ _SHA256_SIGMA0_ADJUSTMENT)
                if index == 29
                else _sigma0(words[index - 15])
            )
        words.append(value & mask)
    words.append(
        (
            _sigma1(words[28])
            + words[23]
            + _sigma0(words[15])
            + words[14]
            + _SHA256_ADJUSTMENT
            - _SHA256_ROUND_CONSTANTS[14]
        )
        & mask
    )
    _expand_sha256_schedule(words, 31)
    working = _sha256_rounds(_SHA256_STATE, words, 14)
    return tuple((x + y) & mask for x, y in zip(_SHA256_INITIAL, working))


def _sha256_digest(data: bytes) -> bytes:
    mask = _U32_MASK
    length = 57 + len(data)
    padded = data[7:] + b"\x80" + b"\x00" * ((55 - length) % 64)
    padded += struct.pack(">Q", length * 8)
    state = _sha256_init(data[:7])
    for offset in range(0, len(padded), 64):
        words = list(struct.unpack(">16I", padded[offset : offset + 64]))
        _expand_sha256_schedule(words)
        working = _sha256_rounds(state, words)
        state = tuple((x + y) & mask for x, y in zip(state, working))
    return struct.pack(">8I", *state)


def _cs64_digest(data: bytes, digest: bytes) -> Tuple[int, int]:
    mask = _U32_MASK
    key_a, key_b = struct.unpack_from("<II", digest)
    key_a |= 1
    key_b |= 1
    factors = ((key_a * _CS64_FACTOR) & mask, (key_b * _CS64_FACTOR) & mask)
    terms = [
        (coefficient * factors[index % 2]) & mask
        for index, (coefficient, _) in enumerate(_CS64_COEFFICIENTS)
    ]
    offsets = [offset for _, offset in _CS64_COEFFICIENTS]
    for index, word in enumerate(_words_le4_even(b"\x00" + data)):
        term = word * (key_a if index % 2 == 0 else key_b)
        offset = _rol16(word) * (0xEF0569FB if index % 2 == 0 else 0xC31713DB)
        if index == 0:
            term += _CS64_ADJUSTMENT0 * factors[0]
            offset += _CS64_ADJUSTMENT1
        terms.append(term & mask)
        offsets.append(offset & mask)
    swap_acc = swap_last = state = acc = 0
    for index in range(0, len(terms), 2):
        x, y = terms[index], terms[index + 1]
        t = _rol16((offsets[index] + x) & mask)
        q = (t * 0x76F50F34) & mask
        swap_acc += (_rol16(q) * 0xC3EFEA97 + q) & mask
        t = _rol16((offsets[index + 1] + y) & mask)
        q = (t * 0x1881CE3C) & mask
        swap_last = (_rol16(q) * 0x35BD1EC9 + q) & mask
        swap_acc = (swap_acc + swap_last) & mask
        state = (state * key_a + x) & mask
        state = (_rol16(state) * 0xCF98B111) & mask
        state = (_rol16(state) * 0x87085B9F) & mask
        state = (_rol16(state) * 0x12CEB96D) & mask
        state = (_rol16(state) * 0x257E1D83) & mask
        acc += state
        t = (state * key_b + y) & mask
        t = (_rol16(t) * 0xA27416F5) & mask
        t = (_rol16(t) * 0xD38396FF) & mask
        state = (_rol16((_rol16(t) * 0x7C932B89) & mask) * 0xBFA49F69) & mask
        acc = (acc + state) & mask
    return swap_last ^ state, swap_acc ^ acc


@lru_cache(maxsize=4)
def _token_hash(data: bytes) -> Tuple[str, str]:
    digest = _sha256_digest(data)
    cs64 = struct.pack("<II", *_cs64_digest(data, digest)).hex().upper()
    return cs64, digest.hex().upper()


def generate_sec_ms_gec() -> str:
    ticks = dt.now(tz.utc).timestamp() + _clock_skew_seconds
    ticks += WIN_EPOCH
    ticks -= ticks % 300
    ticks *= S_TO_NS / 100
    str_to_hash = f"{ticks:.0f}{TRUSTED_CLIENT_TOKEN}".encode("ascii")
    cs64, sha256 = _token_hash(str_to_hash)
    return f"{cs64}-{sha256}"


def _open_tls_socket(host: str, port: int, timeout: float = 25.0) -> ssl.SSLSocket:
    proxy_url = (
        os.environ.get("HTTPS_PROXY")
        or os.environ.get("https_proxy")
        or os.environ.get("HTTP_PROXY")
        or os.environ.get("http_proxy")
    )
    ctx = ssl.create_default_context()
    if not proxy_url:
        raw_sock = socket.create_connection((host, port), timeout=timeout)
        return ctx.wrap_socket(raw_sock, server_hostname=host)

    parsed = urlparse(proxy_url)
    proxy_host = parsed.hostname
    proxy_port = parsed.port or 80
    if not proxy_host:
        raise RuntimeError(f"Invalid proxy URL: {proxy_url}")

    raw_sock = socket.create_connection((proxy_host, proxy_port), timeout=timeout)
    headers = [f"CONNECT {host}:{port} HTTP/1.1", f"Host: {host}:{port}"]
    if parsed.username is not None:
        creds = f"{unquote(parsed.username)}:{unquote(parsed.password or '')}".encode("utf-8")
        headers.append("Proxy-Authorization: Basic " + base64.b64encode(creds).decode("ascii"))
    req = ("\r\n".join(headers) + "\r\n\r\n").encode("ascii")
    raw_sock.sendall(req)

    resp = b""
    while b"\r\n\r\n" not in resp:
        chunk = raw_sock.recv(4096)
        if not chunk:
            raise RuntimeError("Proxy closed connection during CONNECT")
        resp += chunk
    status_line = resp.split(b"\r\n", 1)[0].decode("latin1")
    if " 200 " not in status_line:
        raise RuntimeError(f"Proxy CONNECT failed: {status_line}")

    return ctx.wrap_socket(raw_sock, server_hostname=host)


def _make_ws_frame(opcode: int, payload: bytes) -> bytes:
    mask = secrets.token_bytes(4)
    length = len(payload)
    if length < 126:
        header = bytes([0x80 | opcode, 0x80 | length]) + mask
    elif length < 65536:
        header = struct.pack("!BBH", 0x80 | opcode, 0x80 | 126, length) + mask
    else:
        header = struct.pack("!BBQ", 0x80 | opcode, 0x80 | 127, length) + mask
    masked = bytes(b ^ mask[i & 3] for i, b in enumerate(payload))
    return header + masked


def _recv_exact(sock: ssl.SSLSocket, buf: bytearray, n: int) -> bytes:
    while len(buf) < n:
        chunk = sock.recv(8192)
        if not chunk:
            raise EOFError("WebSocket closed unexpectedly")
        buf.extend(chunk)
    out = bytes(buf[:n])
    del buf[:n]
    return out


def _read_ws_frame(sock: ssl.SSLSocket, buf: bytearray) -> Tuple[int, bytes]:
    b0, b1 = _recv_exact(sock, buf, 2)
    opcode = b0 & 0x0F
    masked = (b1 & 0x80) != 0
    length = b1 & 0x7F
    if length == 126:
        (length,) = struct.unpack("!H", _recv_exact(sock, buf, 2))
    elif length == 127:
        (length,) = struct.unpack("!Q", _recv_exact(sock, buf, 8))
    mask_key = _recv_exact(sock, buf, 4) if masked else b""
    payload = _recv_exact(sock, buf, length)
    if masked:
        payload = bytes(b ^ mask_key[i & 3] for i, b in enumerate(payload))
    return opcode, payload


def _voice_full_name(voice: str) -> str:
    if voice in VOICE_FULL_NAME_MAP:
        return VOICE_FULL_NAME_MAP[voice]
    if voice.startswith("Microsoft Server Speech"):
        return voice
    parts = voice.split("-")
    if len(parts) >= 3:
        locale = f"{parts[0]}-{parts[1]}"
        short = "-".join(parts[2:])
        return f"Microsoft Server Speech Text to Speech Voice ({locale}, {short})"
    return voice


def synthesize_tts(
    text: str,
    out_mp3: Path,
    voice: str = DEFAULT_VOICE,
    rate: str = "+0%",
    pitch: str = "+0Hz",
    volume: str = "+0%",
    max_retries: int = 3,
) -> List[Dict[str, Any]]:
    """
    Synthesize spoken English narration to `out_mp3` using Microsoft Edge Neural TTS
    and return exact WordBoundary events `[{"text": str, "offset_s": float, "dur_s": float}, ...]`.
    """
    global _clock_skew_seconds

    clean_text = " ".join(text.strip().split())
    if not clean_text:
        raise ValueError("Cannot synthesize empty narration text")

    last_err: Optional[Exception] = None
    for attempt in range(max_retries):
        sock: Optional[ssl.SSLSocket] = None
        try:
            sock = _open_tls_socket(BASE_HOST, 443, timeout=30.0)
            conn_id = uuid.uuid4().hex
            gec = generate_sec_ms_gec()
            muid = secrets.token_hex(16).upper()
            ws_key = base64.b64encode(secrets.token_bytes(16)).decode("ascii")
            req_path = (
                f"{BASE_PATH}?TrustedClientToken={TRUSTED_CLIENT_TOKEN}"
                f"&ConnectionId={conn_id}&Sec-MS-GEC={gec}&Sec-MS-GEC-Version={SEC_MS_GEC_VERSION}"
            )
            req_headers = "\r\n".join([
                f"GET {req_path} HTTP/1.1",
                f"Host: {BASE_HOST}",
                "Upgrade: websocket",
                "Connection: Upgrade",
                f"Sec-WebSocket-Key: {ws_key}",
                "Sec-WebSocket-Version: 13",
                "Pragma: no-cache",
                "Cache-Control: no-cache",
                "Origin: chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold",
                (
                    f"User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    f"AppleWebKit/537.36 (KHTML, like Gecko) Chrome/{CHROMIUM_MAJOR_VERSION}.0.0.0 "
                    f"Safari/537.36 Edg/{CHROMIUM_MAJOR_VERSION}.0.0.0"
                ),
                "Accept-Encoding: gzip, deflate, br, zstd",
                "Accept-Language: en-US,en;q=0.9",
                f"Cookie: muid={muid};",
                "",
                "",
            ])
            sock.sendall(req_headers.encode("ascii"))

            buf = bytearray()
            while b"\r\n\r\n" not in buf:
                chunk = sock.recv(4096)
                if not chunk:
                    raise RuntimeError("Edge-TTS closed connection during WebSocket upgrade")
                buf.extend(chunk)
            hdr_end = buf.index(b"\r\n\r\n")
            hdr_text = bytes(buf[:hdr_end]).decode("latin1")
            del buf[: hdr_end + 4]

            if not hdr_text.startswith("HTTP/1.1 101"):
                # Adjust clock skew automatically if server sent a Date header
                for line in hdr_text.splitlines():
                    if line.lower().startswith("date:"):
                        server_dt = parsedate_to_datetime(line.split(":", 1)[1].strip())
                        if server_dt.tzinfo is None:
                            server_dt = server_dt.replace(tzinfo=tz.utc)
                        _clock_skew_seconds = server_dt.timestamp() - dt.now(tz.utc).timestamp()
                        break
                raise RuntimeError(f"Edge-TTS handshake rejected: {hdr_text.splitlines()[0]}")

            ts = dt.now(tz.utc).strftime("%a %b %d %Y %H:%M:%S GMT+0000 (Coordinated Universal Time)")
            cfg_msg = (
                f"X-Timestamp:{ts}\r\n"
                "Content-Type:application/json; charset=utf-8\r\n"
                "Path:speech.config\r\n\r\n"
                '{"context":{"synthesis":{"audio":{"metadataoptions":'
                '{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"true"},'
                '"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n'
            )
            sock.sendall(_make_ws_frame(1, cfg_msg.encode("utf-8")))

            req_id = uuid.uuid4().hex
            ssml = (
                "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>"
                f"<voice name='{xml_escape(_voice_full_name(voice))}'>"
                f"<prosody pitch='{xml_escape(pitch)}' rate='{xml_escape(rate)}' volume='{xml_escape(volume)}'>"
                f"{xml_escape(clean_text)}"
                "</prosody></voice></speak>"
            )
            ssml_msg = (
                f"X-RequestId:{req_id}\r\n"
                "Content-Type:application/ssml+xml\r\n"
                f"X-Timestamp:{ts}Z\r\n"
                "Path:ssml\r\n\r\n"
                f"{ssml}"
            )
            sock.sendall(_make_ws_frame(1, ssml_msg.encode("utf-8")))

            audio_chunks: List[bytes] = []
            word_events: List[Dict[str, Any]] = []

            while True:
                opcode, payload = _read_ws_frame(sock, buf)
                if opcode == 1:
                    txt = payload.decode("utf-8", errors="replace")
                    if "Path:audio.metadata" in txt:
                        body = txt.split("\r\n\r\n", 1)[1]
                        meta = json.loads(body)
                        for item in meta.get("Metadata", []):
                            if item.get("Type") == "WordBoundary":
                                data = item.get("Data", {})
                                word_txt = str(data.get("text", {}).get("Text", "")).strip()
                                if word_txt:
                                    word_events.append({
                                        "text": word_txt,
                                        "offset_s": float(data.get("Offset", 0)) / TICKS_PER_SECOND,
                                        "dur_s": float(data.get("Duration", 0)) / TICKS_PER_SECOND,
                                    })
                    elif "Path:turn.end" in txt:
                        break
                elif opcode == 2:
                    if len(payload) >= 2:
                        hdr_len = struct.unpack("!H", payload[:2])[0]
                        hdr_str = payload[2 : 2 + hdr_len].decode("latin1", errors="replace")
                        if "Path:audio" in hdr_str:
                            audio_chunks.append(payload[2 + hdr_len :])
                elif opcode == 8:
                    break
                elif opcode == 9:
                    sock.sendall(_make_ws_frame(10, payload))

            audio_data = b"".join(audio_chunks)
            if len(audio_data) < 1024:
                raise RuntimeError(f"Synthesized audio unexpectedly small ({len(audio_data)} bytes)")
            if not word_events:
                raise RuntimeError("No WordBoundary metadata returned by Edge-TTS")

            out_mp3.parent.mkdir(parents=True, exist_ok=True)
            out_mp3.write_bytes(audio_data)
            return word_events

        except Exception as err:
            last_err = err
        finally:
            if sock is not None:
                try:
                    sock.close()
                except OSError:
                    pass

    raise RuntimeError(f"Edge-TTS synthesis failed after {max_retries} attempts: {last_err}")
