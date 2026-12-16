"""Provider-native replay carriers stay private to their owning provider."""
from copy import deepcopy
from types import SimpleNamespace

import pytest
from openai import OpenAI

from agent.auxiliary_wire import prepare_chat_messages
from agent.replayed_reasoning import record_chat_issuer
from agent.transports.chat_completions import ChatCompletionsTransport
from providers.base import ProviderProfile

OPENROUTER = "https://openrouter.ai/api/v1"


def test_native_carriers_follow_only_their_owner_on_each_request():
    owner = ProviderProfile(name="native-owner", base_url="process://native-owner")
    owner.native_reasoning_details_type = "native-owner.native_assistant"
    carrier = {"type": owner.native_reasoning_details_type, "messages": [{"text": "private"}]}
    standard = {"type": "reasoning.encrypted", "data": "opaque-signature"}
    history = [{"role": "assistant", "content": "answer", "reasoning_details": [carrier, standard]}]
    original = deepcopy(history)
    transport = ChatCompletionsTransport()

    # The declaring profile gets its carrier on its own (non-HTTP) route, on every request,
    # including after another provider served a turn in between; the other provider on a
    # replaying route sees standard records only.
    for profile in (owner, ProviderProfile(name="other"), owner):
        base_url = owner.base_url if profile is owner else OPENROUTER
        wire = transport.build_kwargs("test", history, provider_profile=profile, base_url=base_url)["messages"]
        expected = [carrier, standard] if profile is owner else [standard]
        assert wire[0]["reasoning_details"] == expected
        assert history == original

    # No declaring profile: a replaying route keeps standard records, a strict route drops the
    # field wholesale (#70233) — never the stored history.
    assert transport.build_kwargs("test", history, base_url=OPENROUTER)["messages"][0]["reasoning_details"] == [standard]
    assert "reasoning_details" not in transport.build_kwargs("test", history, base_url="https://api.groq.com/openai/v1")["messages"][0]
    assert history == original

    only_native = [{"role": "assistant", "content": "answer", "reasoning_details": [carrier]}]
    assert "reasoning_details" not in transport.convert_messages(only_native, base_url=OPENROUTER)[0]


NOUS_PORTAL = "https://inference-api.nousresearch.com/v1"


def test_nous_portal_replays_reasoning_details_on_wire():
    """The Portal forwards assistant carriers to its upstream lanes and the "cumulative replay
    budget" blamed for #118182 does not exist (no 400 across ~440 live replay requests), so the
    Portal reads reasoning_details again. Lookalike hosts never match and still strip."""
    standard = {"type": "reasoning.encrypted", "data": "opaque-signature"}
    history = [{"role": "assistant", "content": "answer", "reasoning_details": [standard]}]
    original = deepcopy(history)
    transport = ChatCompletionsTransport()

    for base_url in (NOUS_PORTAL, "https://stg-inference-api.nousresearch.com/v1"):
        wire = transport.convert_messages(deepcopy(history), base_url=base_url)
        assert wire[0]["reasoning_details"] == [standard]
        assert history == original

    assert "reasoning_details" not in transport.convert_messages(
        deepcopy(history), base_url="https://nousresearch.com.evil.io/v1")[0]


def test_openrouter_replay_unchanged_by_portal_strip():
    """Sibling #129037: the OpenRouter branch of the allowlist still keeps standard
    reasoning_details on the wire."""
    standard = {"type": "reasoning.encrypted", "data": "opaque-signature"}
    history = [{"role": "assistant", "content": "answer", "reasoning_details": [standard]}]
    transport = ChatCompletionsTransport()

    assert transport.convert_messages(deepcopy(history), base_url=OPENROUTER)[0]["reasoning_details"] == [standard]


def test_profile_native_carrier_still_replayed_on_portal_route():
    """A profile declaring a native carrier type consumes replayed details by contract,
    independent of the route allowlist — the Portal strip must not break that."""
    owner = ProviderProfile(name="native-owner", base_url="process://native-owner")
    owner.native_reasoning_details_type = "native-owner.native_assistant"
    carrier = {"type": owner.native_reasoning_details_type, "messages": [{"text": "private"}]}
    standard = {"type": "reasoning.encrypted", "data": "opaque-signature"}
    history = [{"role": "assistant", "content": "answer", "reasoning_details": [carrier, standard]}]
    original = deepcopy(history)
    transport = ChatCompletionsTransport()

    wire = transport.build_kwargs("test", history, provider_profile=owner, base_url=NOUS_PORTAL)["messages"]
    assert wire[0]["reasoning_details"] == [carrier, standard]
    assert history == original


@pytest.mark.parametrize("origin,destination", [
    (NOUS_PORTAL, OPENROUTER),
    (OPENROUTER, NOUS_PORTAL),
    (OPENROUTER, "https://api.kilo.ai/api/gateway"),
    ("https://ai-gateway.vercel.sh/v1", OPENROUTER),
    (OPENROUTER, "https://openrouter.ai:8443/api/v1"),
    (OPENROUTER, "http://openrouter.ai/api/v1"),
    (OPENROUTER, "https://openrouter.ai/api/v2"),
])
def test_encrypted_chat_replay_follows_the_endpoint_and_model(origin, destination):
    encrypted = [{"type": "reasoning.encrypted", "data": "first", "index": 0},
                 {"type": "reasoning.encrypted", "data": "second", "format": "test", "index": 1}]
    signed = {"type": "reasoning.text", "text": "summary", "signature": "keep"}
    call = {"id": "call_1", "type": "function", "function": {"name": "quote", "arguments": "{}"}}
    history = [
        {"role": "assistant", "content": None, "tool_calls": [call], "reasoning_details": [*encrypted, signed]},
        {"role": "tool", "tool_call_id": "call_1", "content": "37"},
        {"role": "assistant", "content": "37", "reasoning_details": encrypted},
    ]
    route = SimpleNamespace(api_mode="chat_completions", base_url=origin, model="vendor/model")
    for message in history[::2]:
        record_chat_issuer(route, message)
    original = deepcopy(history)
    own = [{k: v for k, v in m.items() if k != "display_metadata"} for m in history]
    foreign = [{**own[0], "reasoning_details": [signed]}, own[1], {"role": "assistant", "content": "37"}]
    transport = ChatCompletionsTransport()
    for url, model, expected in (
        (origin, route.model, own), (destination, route.model, foreign), (origin, "other/model", foreign),
        (origin + "/", route.model, own),
    ):
        # The provider label may be stale on a fallback. Always check the actual endpoint.
        wire = transport.build_kwargs(model, history, provider_name="openrouter", base_url=url)["messages"]
        assert wire == expected
        with OpenAI(api_key="test", base_url=url) as client:
            assert prepare_chat_messages(client, {"model": model, "messages": history})["messages"] == expected
        assert history == original


@pytest.fixture
def chat_agent(tmp_path, monkeypatch):
    from run_agent import AIAgent

    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    agent = AIAgent(api_key="test", provider="openrouter", base_url=OPENROUTER, model="vendor/model",
                    quiet_mode=True, skip_context_files=True, skip_memory=True)
    agent._cached_system_prompt = "sys"
    agent._current_turn_timestamp = 1
    return agent


def test_chat_replay_rechecks_an_already_assembled_request_on_fallback(chat_agent):
    from agent.chat_completion_helpers import _iteration_summary_api_messages
    from agent.turn_context import build_api_messages
    from tests.agent.test_run_agent import _mock_response, _mock_tool_call

    agent = chat_agent
    detail = {"type": "reasoning.encrypted", "data": "opaque"}
    response = _mock_response(content="", tool_calls=[_mock_tool_call("quote", "{}", "c1")], reasoning_details=[detail])
    assistant = agent._build_assistant_message(response.choices[0].message, "tool_calls")
    history = [{"role": "user", "content": "quote"}, assistant, {"role": "tool", "tool_call_id": "c1", "content": "37"}]
    original = deepcopy(history)
    request, _ = build_api_messages(agent, history, current_turn_user_idx=0, active_system_prompt="sys",
                                    ext_prefetch_cache=None, plugin_user_context=None)
    summary = _iteration_summary_api_messages(agent, history)
    for prepared in (request, summary):
        for url in (OPENROUTER, NOUS_PORTAL, OPENROUTER):
            agent.base_url = url
            wire = agent._build_api_kwargs(prepared)["messages"]
            turn = next(m for m in wire if m["role"] == "assistant")
            assert turn.get("reasoning_details") == ([detail] if url == OPENROUTER else None)
            assert not any(k.startswith("_") or k == "display_metadata" for k in turn)
            assert turn["tool_calls"][0]["id"] == next(m["tool_call_id"] for m in wire if m["role"] == "tool")
    assert history == original

    # A pre-stamp history has no verifiable origin. Leave the tool turn intact.
    legacy = [{k: v for k, v in m.items() if k != "display_metadata"} for m in history]
    wire = agent._build_api_kwargs(_iteration_summary_api_messages(agent, legacy))["messages"]
    assert all("reasoning_details" not in m for m in wire)
    assert any(m.get("tool_calls") for m in wire)


def test_chat_issuer_does_not_store_endpoint_credentials():
    route = SimpleNamespace(api_mode="chat_completions", base_url="https://user:private@host.test/api?key=secret", model="m")
    row = {"role": "assistant", "reasoning_details": [{"type": "reasoning.encrypted", "data": "blob"}]}
    record_chat_issuer(route, row)
    assert row.get("display_metadata")
    assert all(value not in str(row) for value in ("user:private", "host.test", "secret"))


def test_resumed_chat_only_replays_the_selected_issuers_turns(tmp_path):
    from agent.message_metadata import stamp_reasoning_tokens
    from agent.replayed_reasoning import chat_replay_budget
    from persistence_assembly import open_persistence, profile_scope
    from tests.fixtures.storage_read import conversation
    from tests.fixtures.storage_seed import seed_messages, seed_session

    routes = [SimpleNamespace(api_mode="chat_completions", base_url=url, provider="custom", model="m")
              for url in (OPENROUTER, "https://ai-gateway.vercel.sh/v1")]
    scope = profile_scope(home=tmp_path)
    with open_persistence(scope) as db:
        seed_session(db, "resume", "test")
        for i, route in enumerate(routes, start=1):
            detail = {"type": "reasoning.encrypted", "format": "same-format", "data": f"opaque-{i}"}
            msg = {"role": "assistant", "content": "answer", "reasoning_details": [detail]}
            record_chat_issuer(route, msg)
            stamp_reasoning_tokens(msg, 100 * i)
            seed_messages(db, "resume", {"role": "user", "content": "next"}, msg)

    with open_persistence(scope) as db:
        history = conversation(db, "resume")
    for i, route in enumerate(routes, start=1):
        wire = ChatCompletionsTransport().build_kwargs(route.model, history, base_url=route.base_url)["messages"]
        assert [d["data"] for m in wire for d in m.get("reasoning_details", [])] == [f"opaque-{i}"]
        assert chat_replay_budget(route, history) == 100 * i
        assert all("display_metadata" not in m for m in wire)


def test_chat_upgrade_resumes_tool_loop_without_adopting_legacy_items(tmp_path, chat_agent):
    from agent.chat_completion_helpers import build_assistant_message
    from agent.message_metadata import stamp_reasoning_tokens
    from agent.replayed_reasoning import chat_replay_budget
    from agent.turn_context import build_api_messages
    from persistence_assembly import open_persistence, profile_scope
    from tests.agent.test_run_agent import _mock_response, _mock_tool_call
    from tests.fixtures.storage_read import conversation
    from tests.fixtures.storage_seed import seed_messages, seed_session, seed_usage

    agent = chat_agent
    old = {"type": "reasoning.encrypted", "data": "before"}
    summary = {"type": "reasoning.summary", "summary": "Getting a quote"}
    response = _mock_response(content="", tool_calls=[_mock_tool_call("quote", "{}", "c1")],
                              reasoning_details=[old, summary])
    # Pre-upgrade Hermes saved only the token count. Even a single billing route
    # cannot establish where every message originated (e.g. inherited history).
    legacy = build_assistant_message(agent, response.choices[0].message, "tool_calls")
    stamp_reasoning_tokens(legacy, 100)
    scope = profile_scope(home=tmp_path)
    with open_persistence(scope) as db:
        seed_session(db, "upgrade", "test", model=agent.model,
                     model_config={"base_url": agent.base_url, "provider": agent.provider})
        seed_messages(db, "upgrade", {"role": "user", "content": "quote"}, legacy,
                      {"role": "tool", "tool_call_id": "c1", "content": "37"})
        seed_usage(db, "upgrade", model=agent.model, billing_base_url=agent.base_url,
                   billing_provider=agent.provider, reasoning_tokens=100, api_call_count=1)

    def prepare(history, user_idx):
        request, _ = build_api_messages(agent, history, current_turn_user_idx=user_idx, active_system_prompt="sys",
                                        ext_prefetch_cache=None, plugin_user_context=None)
        return agent._build_api_kwargs(request)["messages"]

    new = {"type": "reasoning.encrypted", "data": "after"}
    with open_persistence(scope) as db:
        history = conversation(db, "upgrade")
        wire = prepare(history, 0)
        assert wire[-2]["reasoning_details"] == [summary]
        assert wire[-2]["tool_calls"][0]["id"] == wire[-1]["tool_call_id"] == "c1"
        assert wire[-1]["content"] == "37"
        assert chat_replay_budget(agent, history) == 0
        agent._last_response_reasoning_tokens = 200
        answer = _mock_response(content="37", reasoning_details=[new])
        seed_messages(db, "upgrade", agent._build_assistant_message(answer.choices[0].message, "stop"),
                      {"role": "user", "content": "next"})

    with open_persistence(scope) as db:
        history = conversation(db, "upgrade")
    assert [d for msg in prepare(history, len(history) - 1) for d in msg.get("reasoning_details", [])] == [summary, new]
    assert chat_replay_budget(agent, history) == 200
    assert history[1]["reasoning_details"] == [old, summary]
