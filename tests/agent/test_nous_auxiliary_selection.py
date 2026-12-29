"""Automatic Nous text routing uses the active account's catalog before sending a prompt."""

import pytest

from agent import auxiliary_client as aux
from hermes_cli import models, models_pricing, nous_account


@pytest.fixture
def governed(monkeypatch):
    calls = []
    catalog = {"~vendor/alias-mini-latest": {}, "vendor/text-mini": {}, "vendor/image-mini": {"generation": True}}

    def fetch(**kwargs):
        calls.append((kwargs["api_key"], kwargs["base_url"]))
        return catalog

    monkeypatch.setattr(aux, "_read_nous_auth", dict)
    monkeypatch.setattr(aux, "_resolve_nous_runtime_api", lambda **kw: ("account", "https://inference.example/v1"))
    monkeypatch.setattr(aux, "_create_openai_client", lambda **kw: object())
    monkeypatch.setattr(nous_account, "nous_policy_present", lambda: True)
    monkeypatch.setattr(models, "get_nous_recommended_aux_model", lambda **kw: "vendor/hidden")
    monkeypatch.setattr(models_pricing, "fetch_models_with_pricing", fetch)
    return catalog, calls


def test_discovery_skips_unavailable_public_default_and_unresolved_alias(governed):
    _, calls = governed
    assert aux._try_nous()[1] == "vendor/text-mini"
    assert calls == [("account", "https://inference.example")]


def test_keeps_recommendation_when_listed(governed):
    catalog, _ = governed
    catalog["vendor/hidden"] = {}
    assert aux._try_nous()[1] == "vendor/hidden"


@pytest.mark.parametrize("empty", [False, True])
def test_no_eligible_text_model_stops_discovery_before_another_provider(governed, monkeypatch, empty):
    catalog, _ = governed
    del catalog["vendor/text-mini"]
    if empty:
        catalog.clear()
    monkeypatch.setattr(aux, "_get_provider_chain", lambda: [
        ("nous", aux._try_nous), ("other", lambda: pytest.fail("left the account"))])
    with pytest.raises(aux.AuxiliaryClientUnavailable):
        aux._try_discovery_chain()


def test_explicit_model_and_unrestricted_accounts_skip_policy_selection(governed, monkeypatch):
    _, calls = governed
    assert aux.resolve_provider_client("nous", "vendor/chosen")[1] == "vendor/chosen"
    monkeypatch.setattr(nous_account, "nous_policy_present", lambda: False)
    assert aux._try_nous()[1] == "vendor/hidden"
    assert not calls
