// Pelota FC · teste da conferência das compras da Apple (sem internet): node functions/teste-apple.js
// Cria na hora (openssl, pasta temporária) uma corrente de certificados de TESTE no lugar da raiz da Apple.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { execSync } = require('child_process');
const { lerJWS, planoApple } = require('./assinatura');
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'apple-')), ler = f => fs.readFileSync(path.join(D, f), 'utf8');
fs.writeFileSync(path.join(D, 'ext.cnf'), '[ca]\nbasicConstraints=critical,CA:true\nkeyUsage=critical,keyCertSign,cRLSign\n[leaf]\nbasicConstraints=critical,CA:false\nkeyUsage=critical,digitalSignature\n');
execSync([
  'openssl ecparam -name prime256v1 -genkey -noout -out root.key',
  'openssl req -x509 -new -key root.key -subj "/CN=Raiz Teste" -days 2 -out root.pem -addext "basicConstraints=critical,CA:true" -addext "keyUsage=critical,keyCertSign,cRLSign"',
  'openssl ecparam -name prime256v1 -genkey -noout -out mid.key', 'openssl req -new -key mid.key -subj "/CN=Meio" -out mid.csr',
  'openssl x509 -req -in mid.csr -CA root.pem -CAkey root.key -CAcreateserial -days 2 -out mid.pem -extfile ext.cnf -extensions ca',
  'openssl ecparam -name prime256v1 -genkey -noout -out leaf.key', 'openssl req -new -key leaf.key -subj "/CN=Folha" -out leaf.csr',
  'openssl x509 -req -in leaf.csr -CA mid.pem -CAkey mid.key -CAcreateserial -days 2 -out leaf.pem -extfile ext.cnf -extensions leaf'].join(' && '), { cwd: D, stdio: 'ignore' });
const der = p => new crypto.X509Certificate(p).raw.toString('base64');
const RAIZ = new crypto.X509Certificate(ler('root.pem')).fingerprint256;
const b64u = b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function assinar(dados, chave, x5c) {
  const h = b64u(JSON.stringify({ alg: 'ES256', x5c: x5c || [der(ler('leaf.pem')), der(ler('mid.pem')), der(ler('root.pem'))] })), p = b64u(JSON.stringify(dados));
  const s = crypto.sign('sha256', Buffer.from(h + '.' + p), { key: chave || ler('leaf.key'), dsaEncoding: 'ieee-p1363' });
  return h + '.' + p + '.' + b64u(s);
}
let ok = 0, falhou = 0;
const t = (nome, f) => { try { f(); ok++; } catch (e) { falhou++; console.log('✗', nome, '→', e.message); } };
const igual = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || '') + ' esperado ' + JSON.stringify(b) + ', veio ' + JSON.stringify(a)); };
const agora = Date.now(), tx = { bundleId: 'br.com.pelotafc.app', productId: 'grupo_mensal', originalTransactionId: '2000001', expiresDate: agora + 30 * 864e5, offerType: 1, offerDiscountType: 'FREE_TRIAL', environment: 'Production' };

t('compra boa passa', () => igual(lerJWS(assinar(tx), null, RAIZ).originalTransactionId, '2000001'));
t('raiz errada (a de verdade da Apple) recusa', () => { try { lerJWS(assinar(tx)); } catch (e) { return; } throw new Error('aceitou'); });
t('conteúdo mexido recusa', () => { const j = assinar(tx).split('.'); j[1] = b64u(JSON.stringify({ ...tx, expiresDate: agora + 9e12 })); try { lerJWS(j.join('.'), null, RAIZ); } catch (e) { return; } throw new Error('aceitou'); });
t('assinado por outra chave recusa', () => { const k = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey; try { lerJWS(assinar(tx, k), null, RAIZ); } catch (e) { return; } throw new Error('aceitou'); });
t('corrente sem o meio recusa', () => { try { lerJWS(assinar(tx, null, [der(ler('leaf.pem')), der(ler('root.pem'))]), null, RAIZ); } catch (e) { return; } throw new Error('aceitou'); });
t('texto qualquer recusa', () => { try { lerJWS('abc', null, RAIZ); } catch (e) { return; } throw new Error('aceitou'); });
t('1º mês grátis = teste', () => { const p = planoApple(tx, null, undefined, agora); igual([p.st, p.teste, p.renova, p.loja], ['ok', true, true, 'apple']); });
t('pago, renovando', () => igual(planoApple({ ...tx, offerType: undefined }, { autoRenewStatus: 1 }, 1, agora).st, 'ok'));
t('cancelou a renovação, ainda no prazo', () => { const p = planoApple({ ...tx, offerType: undefined }, { autoRenewStatus: 0 }, 1, agora); igual([p.st, p.renova], ['cancelada', false]); });
t('venceu', () => igual(planoApple({ ...tx, expiresDate: agora - 1 }, null, 2, agora).st, 'vencida'));
t('reembolsada', () => igual(planoApple({ ...tx, revocationDate: agora - 1 }, null, 5, agora).st, 'revogada'));
t('carência (cartão recusado) estende o prazo', () => { const p = planoApple({ ...tx, expiresDate: agora - 1, offerType: undefined }, { autoRenewStatus: 1, gracePeriodExpiresDate: agora + 3 * 864e5 }, 4, agora); igual([p.st, p.ate > agora], ['atraso', true]); });
t('Sandbox (revisão da Apple / TestFlight) marcado', () => igual(planoApple({ ...tx, environment: 'Sandbox' }, null, 1, agora).sandbox, true));
fs.rmSync(D, { recursive: true, force: true });
console.log(falhou ? `❌ ${falhou} falharam, ${ok} ok` : `✅ ${ok} testes ok`); process.exit(falhou ? 1 : 0);
