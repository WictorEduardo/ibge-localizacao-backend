# Backend IBGE e Comparacao de Distancia

API REST desenvolvida em Node.js com Express para geocodificar municipios, calcular a distancia em linha reta pela formula de Haversine e persistir o relacionamento com os dados da API de Localidades (1.0) do IBGE.

## Estrutura do projeto

* `server.js`: configuracao do Express, validacao de entrada e rotas HTTP.
* `utils/distancia.js`: calculo da distancia em quilometros pela formula de Haversine.
* `utils/geocodificacao.js`: consulta ao Nominatim (OpenStreetMap) com cache em memoria e cabecalho `User-Agent`, evitando bloqueios no navegador.
* `package.json`: dependencias (`express` e `cors`) e scripts de execucao.
* `.gitignore`: ignora `node_modules/` e `dados.json`.

## Rotas disponiveis

* `GET /`: verifica se a API esta ativa e lista as rotas principais.
* `GET /geocodificar?municipio=Recife&uf=PE&estado=Pernambuco`: retorna `{"latitude", "longitude", "origem"}` do municipio informado.
* `GET /registros`: retorna todas as comparacoes salvas.
* `POST /registros`: valida os dados, recalcula `distanciaKm` no servidor via Haversine e persiste no arquivo `dados.json`.

Exemplo de corpo JSON para `POST /registros`:

```json
{
  "ibgeId": 2611606,
  "municipio": "Recife",
  "uf": "PE",
  "regiao": "Nordeste",
  "localizacaoUsuario": {
    "latitude": -8.063169,
    "longitude": -34.871139
  },
  "coordenadasMunicipio": {
    "latitude": -8.047562,
    "longitude": -34.876964
  },
  "origemCoordenadasMunicipio": "nominatim_openstreetmap"
}
```

Exemplo de resposta (`201 Created`):

```json
{
  "id": "1766242380000",
  "ibgeId": 2611606,
  "municipio": "Recife",
  "uf": "PE",
  "regiao": "Nordeste",
  "localizacaoUsuario": {
    "latitude": -8.063169,
    "longitude": -34.871139
  },
  "coordenadasMunicipio": {
    "latitude": -8.047562,
    "longitude": -34.876964
  },
  "origemCoordenadasMunicipio": "nominatim_openstreetmap",
  "distanciaKm": 1.85,
  "criadoEm": "2026-12-21T21:22:00.000Z"
}
```

## Como configurar e executar localmente

1. Tenha o Node.js instalado (https://nodejs.org/).
2. Instale as dependencias:

```bash
npm install
```

3. Inicie o servidor:

```bash
npm start
```

O servidor escuta em `0.0.0.0` na porta `3000` (ou na porta definida em `PORT`).
