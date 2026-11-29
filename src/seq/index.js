// The demo timeline: every sequence owns a slice of the reference video's 131.37 s (same cut points).
import croc from './croc.js';
import rescue from './rescue.js';
import raid from './raid.js';
import forest from './forest.js';
import desert from './desert.js';
import endcard from './endcard.js';

export const sequences = [].concat(croc, rescue, raid, forest, desert, endcard);
export const DURATION = 131.37;
