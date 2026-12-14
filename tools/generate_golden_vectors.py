#!/usr/bin/env python3
"""
Gera spec/golden-vectors.json rodando as funções REAIS do app atual (PWA) num navegador.

Uso:
    python3 tools/generate_golden_vectors.py <caminho/para/meio-a-meio/index.html> <commit>

O arquivo gerado descreve, para cada cenário, o que o app atual calcula (divisão, efeito no
saldo, saldo final). O app novo deve reproduzir estes números, exceto onde a especificação
(spec/regras-do-app-atual.md) diz que a regra muda de propósito.

Requisitos: pip install playwright && playwright install chromium
"""
import json, sys, pathlib
from playwright.sync_api import sync_playwright

if len(sys.argv) != 3:
    sys.exit(__doc__)
LEGACY = pathlib.Path(sys.argv[1]).resolve()
COMMIT = sys.argv[2]
OUT = pathlib.Path(__file__).resolve().parent.parent / 'spec' / 'golden-vectors.json'

PAST, FUTURE = '2020-01-15', '2099-01-15'   # 2099 é sempre futuro; 2020 é sempre passado


def exp(id, amount, paid, mode='equal', a=None, b=None, cur='BRL', rate=1, date=PAST, deleted=False):
    split = {'mode': mode}
    if a is not None:
        split['a'], split['b'] = a, b
    return {'id': id, 'type': 'expense', 'desc': id, 'amount': amount, 'currency': cur, 'rate': rate,
            'date': date, 'paidBy': paid, 'split': split, 'deleted': deleted, 'category': 'x',
            'notes': '', 'createdAt': 1, 'updatedAt': 1}


def settle(id, amount, paid, cur='BRL', rate=1, date='2020-02-01'):
    return {'id': id, 'type': 'settle', 'desc': 'Acerto', 'amount': amount, 'currency': cur, 'rate': rate,
            'date': date, 'paidBy': paid, 'deleted': False, 'notes': '', 'createdAt': 1, 'updatedAt': 1}


# (nome, moeda_base, lançamentos, saldo esperado calculado à mão ou None se for só "observado")
# Convenção: saldo > 0  =>  B deve a A.
R = 0.200787
SCENARIOS = [
    ('sem_lancamentos', 'BRL', [], 0),
    ('igual_a_pagou', 'BRL', [exp('e1', 200, 'a')], 100),
    ('igual_b_pagou', 'BRL', [exp('e1', 200, 'b')], -100),
    ('percentual_70_30_b_pagou', 'BRL', [exp('e1', 100, 'b', 'percent', 70, 30)], -70),
    ('percentual_70_30_a_pagou', 'BRL', [exp('e1', 100, 'a', 'percent', 70, 30)], 30),
    ('valores_exatos_a_pagou', 'BRL', [exp('e1', 100, 'a', 'exact', 30, 70)], 70),
    ('integral_a_pagou', 'BRL', [exp('e1', 80, 'a', 'full')], 80),
    ('integral_b_pagou', 'BRL', [exp('e1', 80, 'b', 'full')], -80),
    ('moeda_estrangeira_a_pagou', 'BRL', [exp('e1', 50, 'a', cur='USD', rate=5)], 125),
    ('moeda_estrangeira_b_pagou', 'BRL', [exp('e1', 50, 'b', cur='USD', rate=5)], -125),
    ('acerto_total_b_paga_a', 'BRL', [exp('e1', 200, 'a'), settle('s1', 100, 'b')], 0),
    ('acerto_total_a_paga_b', 'BRL', [exp('e1', 200, 'b'), settle('s1', 100, 'a')], 0),
    ('acerto_parcial_em_outra_moeda', 'BRL',
     [exp('e1', 1000, 'a'), settle('s1', 20, 'b', cur='USD', rate=5)], 400),
    ('parcela_futura_nao_entra_no_saldo', 'BRL', [exp('e1', 300, 'a', date=FUTURE), exp('e2', 100, 'a')], 50),
    ('excluido_nao_entra_no_saldo', 'BRL', [exp('e1', 300, 'a', deleted=True), exp('e2', 100, 'a')], 50),
    ('misto', 'BRL', [exp('e1', 200, 'a'), exp('e2', 100, 'b', 'percent', 70, 30), exp('e3', 80, 'a', 'full')], 110),
    ('caso_real_base_usd_despesas_em_brl', 'USD',
     [exp('e1', 3000, 'b', cur='BRL', rate=R), exp('e2', 666, 'a', cur='BRL', rate=R)], -234.32),
    # Casos "observados": mostram o arredondamento do app atual (ponto flutuante, round2 só no saldo).
    ('arredondamento_um_centavo', 'BRL', [exp('e1', 100.01, 'a')], None),
    ('arredondamento_acumulado', 'BRL', [exp('e1', 10.01, 'a'), exp('e2', 10.01, 'a'), exp('e3', 10.01, 'a')], None),
]

ADD_MONTHS = [('2026-01-31', k) for k in (0, 1, 2, 3, 12)] + [('2024-02-29', 12), ('2026-11-30', 3), ('2026-12-15', 1)]

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(LEGACY.as_uri())
    page.wait_for_selector('#view')

    vectors, mismatches = [], []
    for name, base, items, expected in SCENARIOS:
        out = page.evaluate("""([base, list]) => {
            config.base = base;
            const o = {}; for (const e of list) o[e.id] = e; items = o;
            return {
              balance: balance(),
              items: list.map(e => ({
                id: e.id,
                counted: !e.deleted && !isFuture(e),
                shares: e.type === 'settle' ? null : shares(e),
                effect: effect(e),
                amount_in_base: inBase(e)
              }))
            };
        }""", [base, items])
        if expected is not None and abs(out['balance'] - expected) > 1e-9:
            mismatches.append((name, out['balance'], expected))
        vectors.append({'name': name, 'base_currency': base, 'items': items,
                        'expected_balance_by_hand': expected, 'legacy': out})

    add_months = [{'date': d, 'months': k, 'result': page.evaluate('([d,k]) => addMonths(d,k)', [d, k])}
                  for d, k in ADD_MONTHS]
    browser.close()

if errors:
    sys.exit('erros JS no app atual: %s' % errors)
if mismatches:
    sys.exit('o app atual NÃO bate com a conta feita à mão: %s' % mismatches)

doc = {
    '_leia-me': ('Gerado por tools/generate_golden_vectors.py a partir do app atual. '
                 'Convenção: saldo > 0 significa que B deve a A. Datas 2099 são sempre futuras (não contam no saldo); '
                 'datas 2020 são sempre passadas. "expected_balance_by_hand" é a conta feita à mão; null = caso apenas observado.'),
    'source': {'repo': 'EUSTAQUIOJRF/meio-a-meio', 'commit': COMMIT},
    'scenarios': vectors,
    'add_months': add_months,
}
OUT.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
print('ok:', len(vectors), 'cenários,', len(add_months), 'casos de addMonths ->', OUT)
for v in vectors:
    print(f"  {v['name']:<40} saldo={v['legacy']['balance']}")
