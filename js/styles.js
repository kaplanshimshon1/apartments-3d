// שלוש הצעות עיצוב. כל צבע כאן נצבע על כל הרהיטים והחומרים בדירה.
const common = {
  white: '#f7f6f2', metal: '#b9bdc0', dark: '#2b2d30', screen: '#1c2024', glass: '#bcd7e2',
  mirror: '#cfdde3', plant: '#5d7f4c', plant2: '#7a9a60', pot: '#c9b9a2', frame: '#5b6066',
  entry: '#4a4038', mamad: '#d9dad6', outfloor: '#cfc6b6', parapet: '#e6dfd1', cap: '#6d675e',
  page: '#f1eadb', book1: '#5b2327', book2: '#1f2f4d', book3: '#23402f', book4: '#4a3220', book5: '#1d1d1f',
};
export const STYLES = [
  { name: 'אלון בהיר', dots: ['#e4d9c6', '#bf9667', '#8fa3b0'], c: { ...common,
    wall: '#f6f2ea', floor: '#e2d8c7', wetfloor: '#cbc4b7', wettile: '#efe9dd', door: '#f5f2ea',
    wood: '#c49c6e', wood2: '#8d6a48', front: '#f3efe6', upper: '#c49c6e', counter: '#dcd5c9',
    sofa: '#b9ad9b', cushion: '#8fa3b0', rug: '#d8cbb4', bedA: '#a9b7c0', bedB: '#c9b48f', bedC: '#9fb0a0', linen: '#f8f5ee' } },
  { name: 'כחול וחול', dots: ['#e9e2d4', '#3f5f86', '#a9825a'], c: { ...common,
    wall: '#f4f1eb', floor: '#dcd4c6', wetfloor: '#aeb8bf', wettile: '#e6ecee', door: '#f7f5f0',
    wood: '#a9825a', wood2: '#6f5238', front: '#486a8f', upper: '#f2efe8', counter: '#eeeae2',
    sofa: '#456489', cushion: '#d9c39c', rug: '#c9d2d8', bedA: '#5f7fa3', bedB: '#8fabc4', bedC: '#cdb68f', linen: '#faf8f3' } },
  { name: 'אפור ואגוז', dots: ['#d3d2ce', '#6e4a32', '#8a8d8c'], c: { ...common,
    wall: '#f1f0ed', floor: '#c5c3bd', wetfloor: '#8f908d', wettile: '#d9d8d3', door: '#ecebe7',
    wood: '#7d573c', wood2: '#4f3626', front: '#8b8e8c', upper: '#7d573c', counter: '#e8e6e1',
    sofa: '#6f7376', cushion: '#b98a5e', rug: '#a9a7a1', bedA: '#8c8f91', bedB: '#a5957f', bedC: '#75838a', linen: '#f5f4f1' } },
];
