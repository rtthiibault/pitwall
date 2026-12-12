/* Calcul initial des cotes, indépendant de l’animation des feux. */
importScripts('model.js' + self.location.search);
self.onmessage = ({ data: { season, weather, priors } }) => {
  self.F1.ref = { TEAM_PRIOR: priors };
  self.postMessage(self.F1.model.simulateAll(season, weather));
};
