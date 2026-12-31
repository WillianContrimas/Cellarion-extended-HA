"""Exercise the actual add handler offline with a fake HA and HTTP transport."""
import asyncio
import runpy
from pathlib import Path
from types import SimpleNamespace as Obj
from unittest.mock import MagicMock, AsyncMock, patch
import sys

class Failure(Exception):
    def __init__(self, **kw):
        self.key=kw['translation_key']

class Response:
    def __init__(self, status, body):
        self.status=status
        self.body=body
    async def __aenter__(self): return self
    async def __aexit__(self,*args): pass
    async def json(self,**kwargs): return self.body

async def test():
    session=MagicMock()
    mocks={k:MagicMock() for k in ['aiohttp','voluptuous','homeassistant.core','homeassistant.exceptions','homeassistant.helpers.aiohttp_client','test_ce.const']}
    mocks['homeassistant.helpers.aiohttp_client'].async_get_clientsession.return_value=session
    mocks['homeassistant.exceptions'].HomeAssistantError=Failure
    mocks['aiohttp'].ClientError=ConnectionError
    mocks['test_ce.const'].DOMAIN='cellarion_extended'
    with patch.dict(sys.modules,mocks):
        module=runpy.run_path(str(Path(__file__).resolve().parents[1]/'custom_components/cellarion_extended/actions.py'),run_name='test_ce.actions')
    ha=MagicMock()
    ha.auth.async_get_user=AsyncMock(return_value=Obj(is_admin=True))
    ha.config_entries.async_entries.return_value=[Obj(data={'cellar':'test','token':'fake'},state=Obj(value='loaded'))]
    module['register'](ha)
    add=ha.services.async_register.call_args_list[0].args[2]
    req=Obj(context=Obj(user_id='test'),data=dict(cellar='test',vintage='2020',producer=' Vin\u0303a  Real ',grapes='Malbec, Chardonnay; Malbec',country='Spain',name='Reserva',type='red',request_id='fixed'))
    async def send(code,data):
        session.post.return_value=Response(code,data)
        return await add(req)
    for code,bottle in [(201,{'_id':'id'}),(200,{'id':'id'}),(201,'id')]:
        assert await send(code,{'bottle':bottle})=={'created':True,'bottle':'id'}
    assert session.post.call_args.kwargs['json']['newWine']['producer']=='Viña Real'
    assert session.post.call_args.kwargs['json']['newWine']['grapes']==['Malbec','Chardonnay']
    assert session.post.call_args.kwargs['headers']['Idempotency-Key']=='fixed'
    assert (await send(200,{'candidates':[{'wine':{'_id':'abc'}}]}))['matches'][0]['_id']=='abc'
    assert (await send(400,{'error':'Invalid country'}))['detail']=='Invalid country'
    assert 'secret' not in (await send(422,{'error':'Bearer secret'}))['detail']
    for code,reason in [(401,'token'),(403,'scope'),(429,'limit'),(200,'uncertain'),(503,'uncertain')]:
        try: await send(code,{})
        except Failure as exc: assert exc.key==reason
        else: raise AssertionError(code)
    req.data['type']='dessert'
    await send(201,{'bottle':'id'})
    assert session.post.call_args.kwargs['json']['newWine']['type']=='dessert'
    print('Offline add tests passed')
if __name__=='__main__': asyncio.run(test())
