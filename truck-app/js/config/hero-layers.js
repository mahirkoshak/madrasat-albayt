/**
 * Places in the home picture, from left to right, in percent of the picture: [left, top, width, height].
 * `box` is where the layers of that place go, and heads of other makes go to the box of their make;
 * `tap` is the truck head, for pressing.
 * The numbers belong to the files in img/hero and come from the render. Change both together.
 */
export const HERO_LAYERS = [
  {
    box: [7.778, 41.5, 23.819, 58.5],
    tap: [11.597, 42.5, 12.535, 28.583],
    mercedes: [8.09, 41.083, 19.861, 58.917],
    volvo: [7.847, 40.5, 20.104, 59.5],
  },
  {
    box: [23.021, 40.25, 20, 59.75],
    tap: [26.84, 41.25, 11.007, 31.25],
    mercedes: [23.229, 39.667, 18.472, 60.333],
    volvo: [23.056, 39.167, 18.611, 60.833],
  },
  {
    box: [40.694, 39.583, 18.576, 60.417],
    tap: [44.514, 40.583, 10.938, 32.667],
    mercedes: [40.729, 38.833, 18.681, 61.167],
    volvo: [40.66, 38.417, 18.646, 61.583],
  },
  {
    box: [56.91, 40.25, 20.069, 59.75],
    tap: [62.153, 41.25, 11.007, 31.25],
    mercedes: [58.299, 39.667, 18.646, 60.333],
    volvo: [58.299, 39.167, 18.646, 60.833],
  },
  {
    box: [68.333, 41.5, 23.924, 58.5],
    tap: [75.868, 42.5, 12.569, 28.583],
    mercedes: [72.049, 41.083, 20.069, 58.917],
    volvo: [72.014, 40.5, 20.139, 59.5],
  },
];
