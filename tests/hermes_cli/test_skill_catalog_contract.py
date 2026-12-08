"""Provider contract additions: row ranking metadata and the share action (validation only)."""
import time

import pytest

from hermes_cli.skill_catalog.identity import source_id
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


def test_rows_carry_optional_category_and_usage():
    ranked, plain = search(row(category='Sales', usage=42), row(id='other', identifier=SOURCE + ':other'))
    assert (ranked['category'], ranked['usage']) == ('Sales', 42)
    assert (plain['category'], plain['usage']) == (None, None)


@pytest.mark.parametrize('bad', [dict(usage=-1), dict(usage=True), dict(category=''), dict(category='x' * 65)])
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
