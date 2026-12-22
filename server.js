const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { calcularDistanciaKm } = require('./utils/distancia');
const { geocodificarMunicipio } = require('./utils/geocodificacao');

const app = express();
const PORT = process.env.PORT || 3000;
const ARQUIVO_DADOS = path.join(__dirname, 'dados.json');

app.use(cors());
app.use(express.json());

function lerRegistros() {
  try {
    if (!fs.existsSync(ARQUIVO_DADOS)) {
      return [];
    }
    const conteudo = fs.readFileSync(ARQUIVO_DADOS, 'utf-8');
    if (!conteudo.trim()) {
      return [];
    }
    const dados = JSON.parse(conteudo);
    return Array.isArray(dados) ? dados : [];
  } catch (erro) {
    console.error('Erro ao ler dados.json:', erro);
    return [];
  }
}

function salvarRegistros(registros) {
  fs.writeFileSync(ARQUIVO_DADOS, JSON.stringify(registros, null, 2), 'utf-8');
}

function coordenadasValidas(ponto) {
  if (!ponto || typeof ponto !== 'object') {
    return false;
  }

  const { latitude, longitude } = ponto;
  return (
    typeof latitude === 'number' &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    typeof longitude === 'number' &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180
  );
}

function listarIpsLocais() {
  const interfaces = os.networkInterfaces();
  const ips = [];

  for (const nome of Object.keys(interfaces)) {
    for (const item of interfaces[nome] || []) {
      if (item.family === 'IPv4' && !item.internal) {
        ips.push(item.address);
      }
    }
  }

  return ips;
}

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    mensagem: 'API IBGE e Comparacao de Distancia ativa.',
    rotas: {
      listar: 'GET /registros',
      criar: 'POST /registros',
      geocodificar: 'GET /geocodificar?municipio=Recife&uf=PE&estado=Pernambuco',
    },
  });
});

app.get('/geocodificar', async (req, res) => {
  const { municipio, uf, estado } = req.query;

  if (
    typeof municipio !== 'string' ||
    municipio.trim() === '' ||
    typeof uf !== 'string' ||
    uf.trim() === ''
  ) {
    return res.status(400).json({
      erro: 'Informe os parametros municipio e uf na consulta.',
    });
  }

  try {
    const coordenadas = await geocodificarMunicipio(municipio, uf, estado);
    if (!coordenadas) {
      return res.status(404).json({
        erro: `Nao foi possivel encontrar coordenadas para ${municipio.trim()}, ${uf.trim().toUpperCase()}.`,
      });
    }

    return res.json(coordenadas);
  } catch (erro) {
    console.error('Erro na geocodificacao:', erro.message);
    return res.status(502).json({
      erro: erro.message || 'Falha ao consultar o servico de geocodificacao.',
    });
  }
});

app.get('/registros', (req, res) => {
  const registros = lerRegistros();
  return res.json(registros);
});

app.post('/registros', (req, res) => {
  const {
    ibgeId,
    municipio,
    uf,
    regiao,
    localizacaoUsuario,
    coordenadasMunicipio,
    origemCoordenadasMunicipio,
  } = req.body || {};

  const idValido =
    (typeof ibgeId === 'number' && Number.isFinite(ibgeId)) ||
    (typeof ibgeId === 'string' && ibgeId.trim() !== '');

  const dadosIbgeValidos =
    idValido &&
    typeof municipio === 'string' &&
    municipio.trim() !== '' &&
    typeof uf === 'string' &&
    uf.trim() !== '';

  if (
    !dadosIbgeValidos ||
    !coordenadasValidas(localizacaoUsuario) ||
    !coordenadasValidas(coordenadasMunicipio)
  ) {
    return res.status(400).json({
      erro: 'Envie ibgeId, municipio, uf, localizacaoUsuario e coordenadasMunicipio validos.',
    });
  }

  const distanciaKm = calcularDistanciaKm(
    localizacaoUsuario.latitude,
    localizacaoUsuario.longitude,
    coordenadasMunicipio.latitude,
    coordenadasMunicipio.longitude
  );

  const registros = lerRegistros();

  const novoRegistro = {
    id: Date.now().toString(),
    ibgeId,
    municipio: municipio.trim(),
    uf: uf.trim().toUpperCase(),
    regiao: typeof regiao === 'string' ? regiao.trim() : '',
    localizacaoUsuario: {
      latitude: localizacaoUsuario.latitude,
      longitude: localizacaoUsuario.longitude,
    },
    coordenadasMunicipio: {
      latitude: coordenadasMunicipio.latitude,
      longitude: coordenadasMunicipio.longitude,
    },
    origemCoordenadasMunicipio:
      typeof origemCoordenadasMunicipio === 'string' &&
      origemCoordenadasMunicipio.trim() !== ''
        ? origemCoordenadasMunicipio.trim()
        : 'nominatim_openstreetmap',
    distanciaKm,
    criadoEm: new Date().toISOString(),
  };

  registros.unshift(novoRegistro);
  salvarRegistros(registros);

  return res.status(201).json(novoRegistro);
});

app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'Corpo JSON invalido.' });
  }
  return next(err);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor ativo em http://localhost:${PORT}`);
  const ips = listarIpsLocais();
  if (ips.length > 0) {
    console.log('Enderecos disponiveis na rede local (para usar no celular):');
    for (const ip of ips) {
      console.log(`  http://${ip}:${PORT}`);
    }
  }
}); 
