import { FilmStage } from '../engine/filmStage';
import { POINT_TO_GALAXY } from './pointToGalaxy';
import { createDust } from './scenes/dust';
import { createGalaxy } from './scenes/galaxy';
import { createNautilus } from './scenes/nautilus';
import { createPlanet } from './scenes/planet';
import { createSquares } from './scenes/squares';
import { createSunflower } from './scenes/sunflower';

export async function createFilm(def=POINT_TO_GALAXY): Promise<FilmStage> {
  if(def.id!==POINT_TO_GALAXY.id){
    const {collection}=await import('./scenes/collection')
    return new FilmStage(def,[collection(def)])
  }
  // Die Zahlen werden als Bild gezeichnet, dafür muss die Schrift da sein
  await document.fonts?.load('150px "Source Serif 4 Variable"', '0123456789').catch(() => {});
  return new FilmStage(
    POINT_TO_GALAXY,
    [createDust(), createSquares(), createSunflower(), createNautilus(), createPlanet(), createGalaxy()]
  );
}
