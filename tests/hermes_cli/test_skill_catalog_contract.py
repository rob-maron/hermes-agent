"""Provider contract additions: row ranking metadata, the share action and the lifecycle fields
(validation only)."""
import time

import pytest

from hermes_cli.skill_catalog.identity import Descriptor, source_id
from hermes_cli.skill_catalog.validation import CatalogError, validate_request, validate_result

SOURCE = source_id('fixture-catalog', 'team')


def row(**changes):
    return dict(dict(id='item', name='Item', description='An item', source=SOURCE, identifier=SOURCE + ':item',
        trust_level='community', repo=None, path=None, tags=[], provider=dict(id='team',
        plugin_id='fixture-catalog', label='Team', version='1', author=None, managed_state='not_installed',
        scan_verdict='safe', actions=['install'])), **changes)


def search(*items):
    return validate_result('search', {'ok': True, 'data': {'items': list(items), 'next_cursor': None}})['items']


def share_review(**changes):
    return dict(dict(review_id='review-1234567890', action='share', identifier=SOURCE + ':my-skill', version='1',
        installation_revision=None, target_relative_path='my-skill', summary='Share my-skill',
        files=[dict(path='SKILL.md', size=40, change='add')], preview_complete=True,
        scan=dict(verdict='safe', policy='allow', summary='', findings=[], complete=True),
        acknowledgements_required=[], policy_revision='policy-1', content_digest='digest-1',
        setup_guidance=[], confirmable=True, review_token='token-12345678901',
        expires_at_ms=int(time.time() * 1000) + 60000), **changes)


def test_rows_carry_optional_category_usage_and_recommended_version():
    ranked, plain = search(row(category='Sales', usage=42, recommended_version='3'),
                           row(id='other', identifier=SOURCE + ':other'))
    assert (ranked['category'], ranked['usage'], ranked['recommended_version']) == ('Sales', 42, '3')
    assert (plain['category'], plain['usage'], plain['recommended_version']) == (None, None, None)


@pytest.mark.parametrize('bad', [dict(usage=-1), dict(usage=True), dict(category=''), dict(category='x' * 65),
                                 dict(recommended_version=3), dict(recommended_version='')])
def test_row_metadata_is_validated(bad):
    with pytest.raises(CatalogError):
        search(row(**bad))


def test_entries_never_offer_share():
    with pytest.raises(CatalogError):
        search(row(provider=dict(row()['provider'], actions=['share'])))


def test_availability_shares_defaults_off():
    assert validate_result('availability', {'ok': True, 'data': {'state': 'ready', 'message': ''}})['shares'] is False
    shared = validate_result('availability', {'ok': True, 'data': {'state': 'ready', 'message': '', 'shares': True}})
    assert shared['shares'] is True


def test_share_review_names_no_version_and_installs_nothing_yet():
    assert validate_request('review', dict(action='share', id='my-skill'))['action'] == 'share'
    with pytest.raises(CatalogError):
        validate_request('review', dict(action='share', id='my-skill', version='1'))
    assert validate_result('review', {'ok': True, 'data': share_review()})['action'] == 'share'
    with pytest.raises(CatalogError):
        validate_result('review', {'ok': True, 'data': share_review(installation_revision='revision-1')})


def test_share_operation_reports_shared():
    operation = dict(operation_id='operation-1234567890', identifier=SOURCE + ':my-skill', action='share',
        state='completed', outcome='shared', managed_state='installed', message='', installation_revision='revision-1')
    assert validate_result('confirm', {'ok': True, 'data': operation})['outcome'] == 'shared'


def available(**changes):
    return validate_result('availability', {'ok': True, 'data': dict(state='ready', message='', **changes)})


def inspection(**changes):
    return validate_result('inspect', {'ok': True, 'data': dict(entry=row(), skill_md='# Item', preview_complete=True,
        files=[dict(path='SKILL.md', size=40, change='add')], **changes)})


def test_a_row_without_lifecycle_fields_is_a_live_skill_nobody_manages():
    plain, = search(row())
    assert (plain['status'], plain['manage'], plain['mine'], plain['requirements']) == ('active', [], False, [])
    assert [plain[key] for key in ('usage_unit', 'installs', 'status_by', 'status_reason', 'status_changed_at_ms',
                                   'published_at_ms')] == [None] * 6


def test_a_row_may_count_installs_beside_its_usage():
    counted, = search(row(usage=12, usage_unit='members', installs=40))
    assert (counted['usage'], counted['usage_unit'], counted['installs']) == (12, 'members', 40)


def test_a_skill_that_is_not_live_offers_no_install():
    hidden, = search(row(status='taken_down', status_by='admin', status_reason='Exposes credentials',
                         status_changed_at_ms=1765411200000, manage=['unpublish', 'restore']))
    assert hidden['provider']['actions'] == []
    assert (hidden['status'], hidden['manage']) == ('taken_down', ['unpublish', 'restore'])


@pytest.mark.parametrize('bad', [dict(status='pending'), dict(status_by='member'), dict(usage_unit='people'),
                                 dict(installs=-1), dict(installs='7'),
                                 dict(manage=['approve']), dict(manage=['publish', 'publish']), dict(mine='yes'),
                                 dict(status_reason=''), dict(published_at_ms='today'),
                                 dict(requirements=['Sandbox only'] * 9), dict(requirements=['x' * 65])])
def test_lifecycle_fields_are_validated(bad):
    with pytest.raises(CatalogError):
        search(row(**bad))


def test_availability_names_the_organization_and_the_viewers_role():
    assert (available()['organization'], available()['role']) == (None, 'member')
    admin = available(organization='Acme Corp', role='admin')
    assert (admin['organization'], admin['role']) == ('Acme Corp', 'admin')
    for bad in (dict(role='owner'), dict(organization=''), dict(organization='x' * 81)):
        with pytest.raises(CatalogError):
            available(**bad)


def test_search_includes_inactive_skills_only_when_asked():
    assert validate_request('search', {})['include_inactive'] is False
    assert validate_request('search', dict(include_inactive=True))['include_inactive'] is True
    with pytest.raises(CatalogError):
        validate_request('search', dict(include_inactive='true'))


@pytest.mark.parametrize('action', ['unpublish', 'takedown', 'restore'])
def test_manage_requires_a_reason_within_the_sources_byte_limit(action):
    assert validate_request('manage', dict(id='item', action=action, reason='Out of date'))['reason'] == 'Out of date'
    # 513 two-byte characters fit the character limit and overflow the 1024-byte one.
    for reason in (None, '   ', 'é' * 513):
        with pytest.raises(CatalogError):
            validate_request('manage', dict(id='item', action=action, reason=reason))


def test_publish_carries_no_reason():
    assert validate_request('manage', dict(id='item', action='publish'))['reason'] is None
    with pytest.raises(CatalogError):
        validate_request('manage', dict(id='item', action='publish', reason='Fixed'))
    with pytest.raises(CatalogError):
        validate_request('manage', dict(id='item', action='approve', reason='Fixed'))


def test_manage_answers_with_the_entry_as_it_is_afterwards():
    changed = row(status='unpublished', status_by='author', manage=['publish'])
    entry = validate_result('manage', {'ok': True, 'data': {'entry': changed}})['entry']
    assert (entry['status'], entry['manage'], entry['provider']['actions']) == ('unpublished', ['publish'], [])


def test_inspect_lifecycle_details_default_to_none():
    plain = inspection()
    assert (plain['content_hash'], plain['security_checks'], plain['versions'], plain['activity']) == (None, [], [], [])


def test_inspect_carries_checks_versions_and_activity():
    detail = inspection(
        content_hash='sha256:0f3a',
        security_checks=[dict(id='secrets', label='No detected credentials or private keys', status='failed',
                              detail='A token-shaped string in SKILL.md')],
        versions=[dict(version='2', published_at_ms=1765411200000, summary=None, author=None)],
        activity=[dict(kind='restored', at_ms=None, actor=None, actor_role=None, reason='Credentials removed')])
    assert detail['security_checks'][0]['status'] == 'failed'
    assert detail['versions'][0]['version'] == '2'
    assert (detail['activity'][0]['kind'], detail['activity'][0]['actor_role']) == ('restored', None)


@pytest.mark.parametrize('bad', [
    dict(security_checks=[dict(id='secrets', label='Secrets', status='skipped', detail=None)]),
    dict(versions=[dict(version='2', published_at_ms='today', summary=None, author=None)]),
    dict(activity=[dict(kind='approved', at_ms=None, actor=None, actor_role=None, reason=None)]),
    dict(activity=[dict(kind='restored', at_ms=None, actor=None, actor_role='member', reason=None)]),
    dict(content_hash='')])
def test_inspect_lifecycle_details_are_validated(bad):
    with pytest.raises(CatalogError):
        inspection(**bad)


def test_a_descriptor_lists_the_providers_features():
    wire = dict(schema_version=1, name='team', label='Team Skills', implementation_revision='1')
    assert Descriptor.from_wire(dict(wire)).features == ()
    described = Descriptor.from_wire(dict(wire, features=['lifecycle']))
    assert (described.features, described.to_wire()['features']) == (('lifecycle',), ['lifecycle'])
    with pytest.raises(ValueError):
        Descriptor.from_wire(dict(wire, features=['lifecycle', 'lifecycle']))
