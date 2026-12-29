"""Which Nous models an auxiliary task may pick by itself when an organization policy applies.

``agent.auxiliary_client`` owns the choice of a fast model. This module only narrows what it can
choose from, so a side task never sends a prompt to a model the account cannot use.
"""

import logging
from collections.abc import Callable

from agent.auxiliary_unavailable import AuxiliaryClientUnavailable

logger = logging.getLogger(__name__)


def within_nous_policy(ids: list[str]) -> list[str]:
    """The ids the organization policy allows, as the pickers narrow them; all of them without a policy."""
    try:
        from hermes_cli.models_pricing import nous_policy_allowed_ids
        allowed = nous_policy_allowed_ids()
    except Exception:
        logger.debug("Nous policy filter unavailable", exc_info=True)
        return ids
    return ids if allowed is None else [mid for mid in ids if mid in allowed and not mid.startswith("~")]


def nous_text_default(model: str, api_key: str, base_url: str, pick_fast: Callable[[list[str]], str]) -> str:
    """A public recommendation need not be available to this account. Use the
    inference credential itself: the active pool entry can differ from the profile default."""
    from hermes_cli.nous_account import nous_policy_present

    if nous_policy_present() is not True:
        return model
    from hermes_cli.models_pricing import _NOUS_CATALOG_TTL_SECONDS, fetch_models_with_pricing

    catalog = fetch_models_with_pricing(
        api_key=api_key, base_url=base_url.rstrip("/").removesuffix("/v1"), timeout=3.0,
        include_sale_original=True, cache_ttl_seconds=_NOUS_CATALOG_TTL_SECONDS)
    # An alias does not say which model would answer. Only auto-select concrete text models here.
    choices = [mid for mid, row in catalog.items() if not mid.startswith("~") and not row.get("generation")]
    if model in choices:
        return model
    picked = pick_fast(choices)
    if not picked:
        # Stop here: falling through discovery could send the prompt to another account.
        raise AuxiliaryClientUnavailable("No eligible Nous text model in the account catalog.")
    return picked
