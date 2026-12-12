"""Acceso a la conversación y cierre humano con una edición vinculada."""
from bs4 import BeautifulSoup
from test_platform import app, approve, client, create_thread, post, save_review


def page(browser, path):
    response = browser.get(path)
    assert response.status_code == 200
    return BeautifulSoup(response.data, 'html.parser')


def test_public_discussion_starts_with_messages_and_visible_reply(app):
    public = client(app)
    assert page(public, '/discusiones').select_one('a[href="/comunidad#documentos"]')
    member = client(app, 'member')
    assert create_thread(member).status_code == 201
    doc = page(public, '/plan.html')
    assert doc.select_one('[data-discuss-section]').text == 'Comentar esta sección'
    assert doc.select_one('.anotaciones a')['href'] == '/discusiones/1#responder'
    topic = page(public, '/discusiones/1')
    reply = topic.select_one('#responder form[data-success="guest-submission"]')
    assert reply and not reply.find_parent('details')
    assert topic.select_one('.comentario').find_next('form') == reply
    assert reply.find_next('details', id='ficha')
    assert not topic.select_one('#ficha form')
    result = post(member, '/api/threads/1/comments', {'body':'Me sumo.'})
    assert page(member, '/discusiones/1').select_one('#mensaje-'+str(result.json['id']))
    history = page(public, '/discusiones?documento=plan&seccion=sombra').select_one('.tabs a:nth-of-type(2)')
    assert all(part in history['href'] for part in ('estado=history', 'documento=plan', 'seccion=sombra'))


def test_closing_only_offers_editions_of_this_discussion(app):
    owner = client(app, 'owner')
    assert create_thread(owner).status_code == 201
    assert create_thread(owner, title='Otro asunto').status_code == 201
    editor = page(owner, '/editar/plan?hilo=1')
    assert editor.select_one('select[name=source_thread] option[selected]')['value'] == '1'
    for version, tid in [(1, 1), (2, 2)]:
        response = post(owner, '/api/documents/plan', {
            'version':version, 'markdown':'## Revisión {#sombra}\n\nContenido '+str(version),
            'status':'proposal', 'reference':'', 'reason':'Motivo '+str(tid), 'source_thread':tid,
        })
        assert response.status_code == 200
    assert save_review(owner, version=3).status_code == 200
    assert approve(app, owner).status_code == 200
    assert post(owner, '/api/threads/1/state', {'action':'propose_close', 'summary':'Listo'}).status_code == 200
    topic = page(owner, '/discusiones/1')
    assert 'Ficha revisada · decisión pendiente' in topic.text
    selector = topic.select_one('select[name=revision_id]')
    assert 'Plan · versión 2' in selector.text and 'Motivo 1' in selector.text and 'Motivo 2' not in selector.text
    assert post(owner, '/api/threads/1/comments', {'body':'Nueva propuesta'}).status_code == 200
    stale = page(owner, '/discusiones/1')
    assert 'Desactualizada' in stale.text
    assert not stale.select_one('button[value=archive]')
    assert stale.select_one('button[value=reopen]')
