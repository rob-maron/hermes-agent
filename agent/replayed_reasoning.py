"""Token price of encrypted reasoning that is replayed on later requests.

Codex/xAI ``encrypted_content`` and Claude thinking ``signature`` are ciphertext, so their bytes are
not their cost; local estimates used to price them at 0 (#100611: a 5M-char native compaction
checkpoint read as 1.29M tokens). But the provider bills each replayed reasoning item as INPUT at the
reasoning count it reported for the turn that minted it (live A/B, same request with and without the
item: gpt-5.6-sol reported 2,765 -> +2,767 billed; claude-opus-5.5 reported 3,959 -> +3,959 billed,
while its readable summary was ~1,016). Pricing it at 0 hid most of a long Codex/xAI session from the
compaction cut, so compression found "nothing to cut" while the bill sat over the window (#125920).

A turn's reasoning is priced at the count stamped on it (``message_metadata.stamp_reasoning_tokens``).
Compaction checkpoints stay at 0: they are cumulative state, priced only by real usage.
"""

from __future__ import annotations

import hashlib
import json
from typing import Any

from agent.message_metadata import CHAT_REASONING_ISSUER, chat_issuer, stamp_chat_issuer, stamped_reasoning_tokens
from hermes_cli.route_identity import normalize_route_base_url

# Turns persisted before the stamp existed: ciphertext characters per billed reasoning token, measured
# live per issuer (OpenAI/Codex ~13.5, xAI grok-4.7 ~1.6). An estimate, used only when no stamp exists.
_LEGACY_CHARS_PER_TOKEN = {"xai_responses": 1.6}
_DEFAULT_LEGACY_CHARS_PER_TOKEN = 13.5


def encrypted_detail(detail: Any) -> bool:
    return isinstance(detail, dict) and detail.get("type") == "reasoning.encrypted"


def chat_issuer_key(base_url: Any, model: Any) -> str:
    """Identify a Chat issuer by resolved endpoint and exact request model, independent of
    local provider aliases. Never persist a raw URL (it may contain credentials)."""
    endpoint = normalize_route_base_url(str(base_url or "").strip())
    model = str(model or "").strip()
    if not endpoint or not model:
        return ""
    return hashlib.sha256(json.dumps([endpoint, model]).encode()).hexdigest()


def record_chat_issuer(route: Any, msg: dict) -> None:
    """One Chat response has one issuer, including turns with several tool calls."""
    if getattr(route, "api_mode", None) != "chat_completions":
        return
    if any(map(encrypted_detail, msg.get("reasoning_details") or ())):
        stamp_chat_issuer(msg, chat_issuer_key(getattr(route, "base_url", ""), getattr(route, "model", "")))


def carry_chat_issuer(route: Any, source: dict, request: dict) -> None:
    """Keep the issuer through Chat retries after display metadata leaves the request."""
    if request.get("reasoning_details") and getattr(route, "api_mode", None) == "chat_completions":
        if issuer := chat_issuer(source):
            request[CHAT_REASONING_ISSUER] = issuer


def chat_budget_issuer(route: Any) -> str:
    """The Chat route's replay key, or empty when the route drops reasoning details."""
    if getattr(route, "api_mode", None) != "chat_completions":
        return ""
    from agent.message_sanitization import RD, route_reasoning_carriers

    url = getattr(route, "base_url", "")
    model = getattr(route, "model", "")
    if not url or not model:
        return ""
    # Agents know which fields the route has rejected. The compressor has only static route facts.
    replay_route = getattr(route, "_reasoning_replay_route", None)
    carriers = (replay_route().carriers if callable(replay_route)
                else route_reasoning_carriers(getattr(route, "provider", ""), url))
    return chat_issuer_key(url, model) if carriers and RD in carriers else ""


def chat_replay_tokens(msg: Any, issuer: str) -> int:
    """Price a matching assistant turn once, even when it has multiple encrypted items."""
    if not issuer or not isinstance(msg, dict) or msg.get("role") != "assistant":
        return 0
    details = msg.get("reasoning_details")
    if not isinstance(details, list) or chat_issuer(msg) != issuer or codex_reasoning_replay_tokens(msg):
        return 0
    for detail in details:
        if encrypted_detail(detail) and (detail.get("data") or detail.get("encrypted_content") or detail.get("signature")):
            return stamped_reasoning_tokens(msg)
    return 0


def chat_replay_budget(route: Any, messages: list) -> int:
    """Add only eligible Chat replay to estimates. Usage anchors already include it."""
    issuer = chat_budget_issuer(route)
    return sum(chat_replay_tokens(msg, issuer) for msg in messages) if issuer else 0


def strip_opaque_replay_items(items: Any) -> Any:
    """``codex_reasoning_items`` with ``encrypted_content`` blanked; the ciphertext is priced separately
    (:func:`codex_reasoning_replay_tokens`), never by its bytes as text."""
    if not isinstance(items, list):
        return items
    return [
        {k: ("" if k == "encrypted_content" else v) for k, v in item.items()} if isinstance(item, dict) else item
        for item in items
    ]


def codex_reasoning_replay_tokens(msg: Any) -> int:
    """Billed input cost of the encrypted reasoning an assistant row (or a converted Responses
    ``reasoning`` input item) replays. Compaction checkpoints are excluded."""
    if isinstance(msg, dict) and msg.get("type") == "reasoning":
        return _legacy_tokens([msg])
    items = msg.get("codex_reasoning_items") if isinstance(msg, dict) and msg.get("role") == "assistant" else None
    if not isinstance(items, list):
        return 0
    reasoning = [item for item in items if isinstance(item, dict) and item.get("type") != "compaction"]
    if not _legacy_tokens(reasoning):
        return 0
    return stamped_reasoning_tokens(msg) or _legacy_tokens(reasoning)


def _legacy_tokens(items: list[Any]) -> int:
    return sum(
        int(len(item["encrypted_content"]) / _LEGACY_CHARS_PER_TOKEN.get(
            str(item.get("_issuer_kind") or ""), _DEFAULT_LEGACY_CHARS_PER_TOKEN))
        for item in items
        if isinstance(item, dict) and isinstance(item.get("encrypted_content"), str) and item["encrypted_content"]
    )


def signed_thinking_replay_tokens(msg: Any, readable_tokens: int) -> int:
    """Billed input cost of an Anthropic-signed thinking carrier a kept-thinking route replays: the
    provider-reported count when stamped (the server re-expands the FULL thinking from the
    signature), else the readable text's estimate (summary, or 0 for ``redacted_thinking``)."""
    return stamped_reasoning_tokens(msg) or readable_tokens
