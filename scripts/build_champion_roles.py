"""Gera src/database/champion_roles.json (campeão -> rotas) para as abas por rota.

Fonte: assets/games.csv do compgap (jogos profissionais com o campeão de cada
rota). Uma rota entra para o campeão se tem >= 5% dos jogos dele (e pelo menos
5 jogos); a rota mais jogada entra sempre. Campeões sem dados ficam só na aba "All".

Rodar de novo depois de atualizar os datasets do compgap:
  python3 scripts/build_champion_roles.py ../compgap/assets/games.csv
"""
import csv
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

ORDEM = ["top", "jng", "mid", "bot", "sup"]
MIN_SHARE, MIN_GAMES = 0.05, 5

fonte = Path(sys.argv[1] if len(sys.argv) > 1 else "../compgap/assets/games.csv")
cont = defaultdict(Counter)
with fonte.open() as f:
    for row in csv.DictReader(f):
        for r in ORDEM:
            for lado in ("blue", "red"):
                champ = row.get(f"{r}_{lado}")
                if champ:
                    cont[champ][r] += 1

saida = {}
for champ, c in sorted(cont.items()):
    total = sum(c.values())
    principal = c.most_common(1)[0][0]
    rotas = {r for r, n in c.items() if n >= MIN_GAMES and n / total >= MIN_SHARE} | {principal}
    saida[champ] = [r for r in ORDEM if r in rotas]

destino = Path(__file__).resolve().parent.parent / "src" / "database" / "champion_roles.json"
destino.write_text(json.dumps(saida, indent=1, ensure_ascii=False) + "\n")
print(f"{len(saida)} campeões -> {destino}")
