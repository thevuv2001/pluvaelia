const NAMES =
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen';

const named = new Set(NAMES.split(' '));

/** Named colors that are dark enough to need white words. */
const DARK = new Set(
  'black blue blueviolet brown crimson darkblue darkcyan darkgreen darkmagenta darkolivegreen darkorchid darkred darkslateblue darkslategray darkslategrey darkviolet dimgray dimgrey firebrick forestgreen gray green grey indigo maroon mediumblue mediumvioletred midnightblue navy olive purple rebeccapurple red royalblue saddlebrown seagreen sienna slateblue slategray slategrey steelblue teal'.split(
    ' '
  )
);

/** `#fde68a` and `#orange` as CSS colors; undefined for anything else. */
export const readColor = (text: string): string | undefined => {
  if (/^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.test(text)) {
    return text.toLowerCase();
  }
  const name = text.slice(1).toLowerCase();
  return named.has(name) ? name : undefined;
};

const partsOf = (color: string): number[] => {
  const hex = color.length < 7 ? color.replace(/[^#]/g, '$&$&') : color;
  return [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
};

const lightness = (color: string): number => {
  const [r, g, b] = partsOf(color).map((value) => {
    const part = value / 255;
    return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Whether white words can be read better than black ones on this color. */
export const isDark = (color: string): boolean =>
  color.startsWith('#') ? lightness(color) < 0.18 : DARK.has(color);

/** `amount` of `color` over `base`. Both are written with `#`; other colors stay as they are. */
export const blend = (color: string, base: string, amount: number): string => {
  if (!color.startsWith('#') || !base.startsWith('#')) {
    return color;
  }
  const under = partsOf(base);
  return `#${partsOf(color)
    .map((part, i) => Math.round(part * amount + under[i] * (1 - amount)))
    .map((part) => part.toString(16).padStart(2, '0'))
    .join('')}`;
};

/** WCAG contrast of two colors, from 1 to 21. A name counts as different from everything. */
export const contrast = (a: string, b: string): number => {
  if (!a.startsWith('#') || !b.startsWith('#')) {
    return 21;
  }
  const [low, high] = [lightness(a), lightness(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};
