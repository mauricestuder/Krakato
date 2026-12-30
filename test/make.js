// one figure of every fighter, for the test pages. don: the boss of the story
import { readFigure, Quibbo, HEIGHT } from '../js/figure.js'; import { Glubbok } from '../js/slime.js'; import { Golem, SIZE } from '../js/golem.js'; import { Puppet, SIZE as WOOD } from '../js/twizzy.js';
const file = {}, read = (w) => (file[w] ||= readFigure(`../models/${w}.bin`));
export const make = async (w, don) => (w === 'quibbo' ? new Quibbo(await read(w)) : w === 'twizzy' ? new Puppet(await read(w)) : w === 'rukko' ? new Golem(don) : new Glubbok());
export const TALL = { quibbo: HEIGHT, glubbok: 1, rukko: SIZE, twizzy: WOOD };
