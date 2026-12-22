const https = require('https');

const cacheCoordenadas = new Map();
const TIMEOUT_MS = 10000;

function normalizarChave(municipio, uf) {
  return `${municipio}|${uf}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function consultarNominatim(endereco) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(
    endereco
  )}`;

  const opcoes = {
    headers: {
      'User-Agent': 'IBGE-Distancia-App/1.0 (atividade-academica)',
      Accept: 'application/json',
      'Accept-Language': 'pt-BR',
    },
    timeout: TIMEOUT_MS,
  };

  return new Promise((resolve, reject) => {
    let finalizado = false;

    function concluirErro(erro) {
      if (!finalizado) {
        finalizado = true;
        reject(erro);
      }
    }

    function concluirSucesso(dados) {
      if (!finalizado) {
        finalizado = true;
        resolve(dados);
      }
    }

    const req = https.get(url, opcoes, (res) => {
      let corpo = '';
      res.setEncoding('utf8');

      res.on('data', (parte) => {
        corpo += parte;
      });

      res.on('end', () => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          concluirErro(
            new Error(`Servico de geocodificacao respondeu com status ${res.statusCode}.`)
          );
          return;
        }

        try {
          const json = JSON.parse(corpo);
          concluirSucesso(json);
        } catch (erro) {
          concluirErro(new Error('Resposta invalida do servico de geocodificacao.'));
        }
      });
    });

    req.on('timeout', () => {
      req.destroy(new Error('Tempo esgotado ao consultar o servico de geocodificacao.'));
    });

    req.on('error', (erro) => {
      concluirErro(erro);
    });
  });
}

async function geocodificarMunicipio(municipio, uf, estado) {
  const municipioLimpo = String(municipio || '').trim();
  const ufLimpa = String(uf || '').trim().toUpperCase();
  const estadoLimpo = String(estado || '').trim();

  const chave = normalizarChave(municipioLimpo, ufLimpa);
  if (cacheCoordenadas.has(chave)) {
    return cacheCoordenadas.get(chave);
  }

  const tentativas = [`${municipioLimpo}, ${ufLimpa}, Brasil`];
  if (estadoLimpo && estadoLimpo.toUpperCase() !== ufLimpa) {
    tentativas.push(`${municipioLimpo}, ${estadoLimpo}, Brasil`);
  }

  for (const endereco of tentativas) {
    const resultados = await consultarNominatim(endereco);
    if (Array.isArray(resultados) && resultados.length > 0) {
      const latitude = Number(resultados[0].lat);
      const longitude = Number(resultados[0].lon);

      if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
        const coordenadas = {
          latitude,
          longitude,
          origem: 'nominatim_openstreetmap',
        };
        cacheCoordenadas.set(chave, coordenadas);
        return coordenadas;
      }
    }
  }

  return null;
}

module.exports = {
  geocodificarMunicipio,
};
