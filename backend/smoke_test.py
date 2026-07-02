import json
import random
import urllib.request

base = 'http://127.0.0.1:8000'
email = f'smoke{random.randint(1, 9999)}@example.com'

signup_req = urllib.request.Request(
    base + '/auth/signup',
    data=json.dumps({'name': 'Smoke User', 'email': email, 'password': 'Password1'}).encode(),
    headers={'Content-Type': 'application/json'},
    method='POST',
)
with urllib.request.urlopen(signup_req, timeout=10) as r:
    print('signup', r.status)

login_req = urllib.request.Request(
    base + '/auth/login',
    data=json.dumps({'email': email, 'password': 'Password1'}).encode(),
    headers={'Content-Type': 'application/json'},
    method='POST',
)
with urllib.request.urlopen(login_req, timeout=10) as r:
    payload = json.load(r)
    token = payload['access_token']
    print('login', len(token))

dashboard_req = urllib.request.Request(base + '/dashboard', headers={'Authorization': 'Bearer ' + token}, method='GET')
with urllib.request.urlopen(dashboard_req, timeout=10) as r:
    data = json.load(r)
    print('dashboard', data['want_to_read'], data['reading'], data['finished'])
