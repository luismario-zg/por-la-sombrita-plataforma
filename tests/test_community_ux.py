"""Recorridos de tareas y encuentros con datos ficticios."""
from test_community import app, client, create_open, due, post


def test_own_invitation_before_available_work_and_no_commitment_on_reject(app):
    ana, beto = client(app, 'ana'), client(app, 'beto')
    create_open(ana, title='Tarea propuesta', assignee_id=4)
    create_open(ana, title='Otra tarea urgente', priority='urgent')
    page = beto.get('/trabajo').text
    assert page.index('Mis pendientes') < page.index('Disponibles')
    assert page.index('<h3>Tarea propuesta') < page.index('<h3>Otra tarea urgente')
    assert 'Te proponen esta tarea' in page and 'Rechazar sin compromiso' in page
    assert '/api/community/tasks/1/assignment' not in ana.get('/trabajo').text
    assert post(beto, '/api/community/tasks/1/assignment', {'decision': 'reject'}).status_code == 200
    assert 'Te proponen esta tarea' not in beto.get('/trabajo').text
    reader = client(app, 'reader').get('/trabajo').text
    assert 'Editar detalles' not in reader and 'Confirmar que me encargo' not in reader
    public = client(app).get('/trabajo').text
    assert 'Entrar para tomarla' in public and 'Proponer una tarea sin cuenta' in public


def test_current_version_decision_and_separate_closure(app):
    ana, beto = client(app, 'ana'), client(app, 'beto')
    create_open(ana, assignee_id=3, due_date=due())
    api = '/api/community/tasks/1'
    assert post(ana, api+'/deliverable', {'body': 'Primer mapa'}).status_code == 200
    assert 'Revisar entrega' not in ana.get('/trabajo').text
    assert 'Revisar entrega' in beto.get('/trabajo').text
    assert post(beto, api+'/reviews', {'decision': 'changes', 'version': 1, 'comment': 'Falta la hora.'}).status_code == 200
    assert 'Corregir entrega' in ana.get('/trabajo').text
    assert post(ana, api+'/deliverable', {'body': 'Mapa con hora'}).status_code == 200
    review = {'decision': 'approve', 'version': 1, 'comment': 'Todo listo.'}
    assert post(beto, api+'/reviews', review).status_code == 409
    page = ana.get('/trabajo').text
    assert 'En revisión' in page and 'Corregir entrega' not in page
    assert 'Falta la hora.' in page and 'Revisiones anteriores' in page
    assert post(beto, api+'/reviews', dict(review, version=2)).status_code == 200
    page = beto.get('/trabajo').text
    assert 'Revisar entrega' not in page and 'Entrega aprobada' in page
    assert 'Registrar trabajo realizado' in page and 'Cerrar sin completar' in page


def test_calls_show_active_first_with_local_time_and_questions(app):
    ana = client(app, 'ana')
    payload = {'title': 'Recorrido', 'copy': 'Nos vemos en la plaza.', 'publish_at': '2020-01-01T12:00',
               'starts_at': '2099-02-01T10:30', 'valid_until': '2099-02-01T14:00'}
    assert post(ana, '/api/community/calls', payload).status_code == 201
    previous = dict(payload, title='Taller anterior', starts_at='2021-02-01T10:30', valid_until='2021-02-01T11:30')
    assert post(ana, '/api/community/calls', previous).status_code == 201
    page = client(app).get('/convocatorias').text
    assert page.index('Recorrido') < page.index('Taller anterior')
    assert '01/02/2099 · 10:30' in page and 'Monterrey' in page
    assert 'href="#preguntar-1"' in page and 'id="preguntar-1"' in page
    assert 'href="#preguntar-2"' not in page and 'Crear convocatoria' not in page
