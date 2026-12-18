/** Scene registry, in walking order (the Gate is the HTML overlay in index.html). */
import type { SceneModule } from './kit';
import { thisway } from './thisway';
import { walkway } from './walkway';
import { sayings } from './sayings';
import { lamps } from './lamps';
import { witnesses } from './witnesses';
import { film } from './film';
import { father } from './father';
import { songScene } from './song';
import { table } from './table';
import { turn } from './turn';
import { prayer } from './prayer';
import { heritage } from './heritage';

export const SCENES: SceneModule[] = [thisway, walkway, sayings, lamps, witnesses, film, father, songScene, table, turn, prayer, heritage];
