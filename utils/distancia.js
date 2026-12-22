const RAIO_TERRA_KM = 6371;

function grausParaRadianos(graus) {
  return (graus * Math.PI) / 180;
}

function calcularDistanciaKm(lat1, lon1, lat2, lon2) {
  const phi1 = grausParaRadianos(lat1);
  const phi2 = grausParaRadianos(lat2);
  const deltaPhi = grausParaRadianos(lat2 - lat1);
  const deltaLambda = grausParaRadianos(lon2 - lon1);

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) *
      Math.cos(phi2) *
      Math.sin(deltaLambda / 2) *
      Math.sin(deltaLambda / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((RAIO_TERRA_KM * c).toFixed(2));
}

module.exports = {
  calcularDistanciaKm,
};
