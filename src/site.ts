import { tx } from "./lib/i18n";
// Change the site name / copy here and it updates everywhere.
export const SITE = {
  name: "Doodad",
  get description() {
    return tx(
      "Hold a button for as long as you can, throw moons at a planet, or grow a plant by not touching anything. Most of these take about a minute.",
      "Bir tuşa olabildiğince uzun bas, bir gezegene ay fırlat ya da hiçbir şeye dokunmadan bir bitki büyüt. Çoğu bir dakika kadar sürer.",
    );
  },
};
