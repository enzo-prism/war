import { atlasModel } from "./atlasModels";
import * as T from "three";
import { hero, faction } from "./cast.ts";
import { Form } from "./sculpt";
import { face } from "./faces";
const red = "c92132",
  wine = "891525",
  navy = "172341",
  snow = "dadde6",
  gray = "88879c",
  gold = "ffcf29",
  blue = "048acf",
  black = "17171e",
  rose = "f84889",
  pink = "ff93bc",
  peach = "e9a37b",
  copper = "*d47028",
  slate = "*b6c5d1",
  silver = "*dce4ea",
  sand = "*dcbf97";
const cache = new Map<number, T.BufferGeometry>();
export function champion(k: number, distant = false) {
  const id = k + (distant ? 1000 : 0);
  if (!cache.has(id)) cache.set(id, build(k, distant));
  return cache.get(id)!.clone();
}
function build(k: number, distant: boolean) {
  if (k >= 37) return atlasModel(k, distant);
  const { id, build: b } = hero(k)!,
    g = new Form(distant);
  const imperial = faction(k) === 1;
  const royal = id === "thragg" || id === "argall",
    crown = id === "argall",
    nolan = id === "nolan",
    mark = id === "mark",
    eve = id === "eve",
    tech = id === "tech",
    bot = id === "robot",
    beast = id === "beast",
    undead = id === "gda",
    immortal = id === "immortal",
    cecil = id === "cecil",
    allen = id === "allen",
    dark = id === "dark",
    armor = tech || bot || undead;
  const slim = eve || id === "anissa" || id === "thula";
  const suit = royal
    ? red
    : nolan
      ? snow
      : mark
        ? navy
        : eve
          ? rose
          : tech
            ? slate
            : bot
              ? copper
              : undead
                ? sand
                : beast
                  ? "2b2933"
                  : immortal
                    ? navy
                    : dark
                      ? "211e30"
                      : allen
                        ? "399c65"
                        : cecil
                          ? "25283b"
                          : id === "thaedus"
                            ? "bfb198"
                            : id === "anissa"
                              ? "9796a8"
                              : snow;
  const accent = royal
    ? crown
      ? "afa487"
      : gray
    : nolan
      ? red
      : mark
        ? gold
        : eve
          ? pink
          : tech
            ? navy
            : bot
              ? "*733628"
              : undead
                ? "393442"
                : beast
                  ? red
                  : immortal
                    ? gold
                    : dark
                      ? "817895"
                      : allen
                        ? "337458"
                        : cecil
                          ? whiteShirt
                          : gray;
  const legs =
    id === "anissa"
      ? snow
      : nolan
        ? red
        : royal
          ? accent
          : tech
            ? navy
            : allen
              ? "382943"
              : beast
                ? black
                : suit;
  const skin =
    (
      {
        lucan: "764232",
        dark: "904b34",
        allen: "f37e2c",
        beast: "f5f0ef",
        eve: "ffd2b7",
        cecil: "e1ac99",
        thula: "d7a682",
        thragg: "cd8058",
        gda: "392f35",
        tech: slate,
        robot: copper,
      } as Record<string, string>
    )[id] || peach;
  const hair =
    (
      {
        thula: "babaC6",
        argall: "e1ddd2",
        conquest: "f2f2ea",
        thaedus: "f3e5c7",
        anissa: "352b32",
        vidor: "e6c481",
        eve: "d5401d",
        immortal: "212134",
      } as Record<string, string>
    )[id] || black;
  const w = slim ? 0.214 : cecil ? 0.243 : 0.291,
    d = slim ? 0.155 : 0.186,
    waist = id === "lucan" ? 0.267 : slim ? 0.131 : cecil ? 0.195 : 0.179;
  const breast = mark ? gold : immortal ? gold : suit;
  g.shell(
    mark || immortal ? navy : suit,
    [
      [0.935, 0.127 * b, 0.096],
      [1.03, waist * b, 0.142],
      [1.155, waist * b, 0.132],
      [1.285, (w - 0.053) * b, d * 0.91],
      [1.485, w * b, d],
      [1.551, w * b, 0.141],
      [1.605, w * 0.72 * b, 0.116],
      [1.646, 0.103, 0.086],
    ],
    20,
  );
  g.egg(legs, 0, 0.956, 0, 0.204 * b, 0.146, 0.14);
  g.shell(cecil ? suit : accent, [
    [0.976, (waist + 0.025) * b, 0.146],
    [1.024, (waist + 0.019) * b, 0.151],
    [1.085, (waist + 0.012) * b, 0.148],
  ]);
  g.rod(
    cecil || beast
      ? skin
      : mark
        ? gold
        : immortal
          ? gold
          : armor
            ? accent
            : suit,
    [0, 1.55, 0],
    [0, 1.778, 0],
    0.117 * b,
    0.085 * b,
    16,
  );
  if (id === "lucan") g.egg(suit, 0, 1.225, 0.035, 0.26 * b, 0.266, 0.197);
  if (!cecil && !slim && !mark && !immortal && !nolan)
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1]) {
        g.egg(
          breast,
          s * 0.055 * b,
          1.312 - i * 0.081,
          d * 0.74,
          0.069 * b,
          0.054,
          0.029,
        );
      }
  for (const s of [-1, 1]) {
    if (!cecil)
      g.egg(
        breast,
        s * w * b * 0.444,
        1.463,
        0.089,
        w * b * 0.52,
        slim ? 0.093 : 0.127,
        d * 0.58,
        0,
        s * 0.058,
        s * 0.03,
      );
    g.egg(
      mark ? blue : immortal ? gold : suit,
      s * 0.141 * b,
      1.579,
      -0.004,
      0.159 * b,
      0.082,
      0.123,
      0,
      0,
      -s * 0.29,
    );
    const x = s * 0.304 * b,
      leg = s * 0.109 * b;
    const gauntlet = id === "conquest" && s < 0,
      iron = "*99877a";
    const sleeve = gauntlet
      ? iron
      : beast || id === "anissa"
        ? snow
        : mark || immortal
          ? navy
          : tech
            ? slate
            : suit;
    const glove =
      id === "anissa"
        ? snow
        : gauntlet
          ? iron
          : mark || immortal
            ? gold
            : eve
              ? pink
              : royal
                ? red
                : beast
                  ? red
                  : nolan
                    ? red
                    : cecil
                      ? skin
                      : tech
                        ? silver
                        : suit;
    const bulk = (gauntlet ? 1.35 : slim ? 0.85 : cecil ? 0.83 : 1) * b;
    g.part = s < 0 ? 2 : 3;
    g.arm(sleeve, mark ? blue : sleeve, x, bulk);
    if (armor || gauntlet || immortal) {
      g.egg(
        immortal ? snow : gauntlet ? iron : accent,
        x + s * 0.073 * b,
        1.512,
        0,
        0.062 * bulk,
        0.115 * bulk,
        0.115 * bulk,
      );
      g.egg(
        gauntlet ? iron : sleeve,
        x + s * 0.091 * b,
        1.512,
        0,
        0.056 * bulk,
        0.093 * bulk,
        0.093 * bulk,
      );
      if (bot || tech)
        g.egg(
          bot ? "*e8873d" : "*8a9eb7",
          x + s * 0.138 * b,
          1.512,
          0,
          0.011,
          0.053,
          0.053,
        );
    }
    if (beast)
      g.rod(black, [x, 1.205, 0], [x, 1.31, 0], 0.112 * bulk, 0.115 * bulk);
    g.part = s < 0 ? 4 : 5;
    g.egg(
      armor || gauntlet ? black : sleeve,
      x,
      1.19,
      0,
      0.083 * bulk,
      0.088,
      0.081 * bulk,
    );
    g.shell(cecil ? suit : glove, [
      [0.867, 0.053 * bulk, 0.061 * bulk, x],
      [0.998, 0.081 * bulk, 0.089 * bulk, x],
      [1.104, 0.097 * bulk, 0.095 * bulk, x],
      [1.167, 0.083 * bulk, 0.078 * bulk, x],
      [1.21, 0.046, 0.061, x],
    ]);
    if (!armor && !beast && !gauntlet)
      for (const y of [0.922, 0.943, 1.107]) {
        const r = (y < 1 ? 0.077 : 0.098) * bulk;
        const c = cecil ? suit : glove;
        g.rod(c, [x, y, 0], [x, y + 0.011, 0], r, r + 0.001, 16);
      }
    if (gauntlet || armor || beast)
      for (let i = 0; i < 4; i++) {
        const y = 0.932 + i * 0.061,
          r = (0.077 + 0.009 * i) * bulk;
        g.rod(
          i === 0 && beast ? "*bd8e40" : glove,
          [x, y, 0],
          [x, y + 0.047, 0],
          r,
          r + 0.008,
          12,
        );
      }
    g.egg(glove, x, 0.852, 0.014, 0.077 * bulk, 0.094 * bulk, 0.078 * bulk);
    for (let j = 0; j < 4; j++)
      g.egg(
        glove,
        x + s * 0.035 * bulk,
        0.835,
        (j - 1.5) * 0.035 * bulk + 0.014,
        0.046 * bulk,
        0.058 * bulk,
        0.024 * bulk,
      );
    g.egg(
      glove,
      x - s * 0.043 * bulk,
      0.847,
      0.064 * bulk,
      0.039 * bulk,
      0.068 * bulk,
      0.032 * bulk,
      0.37,
    );
    if (tech || bot || eve)
      g.egg(
        bot ? "+8df548" : eve ? "+ff5cd0" : "+61ffb7",
        x,
        0.787,
        0.034,
        0.036,
        0.026,
        0.036,
      );
    if (cecil && s < 0) {
      g.rod(black, [x, 0.906, -0.032], [x, 0.71, -0.032], 0.033, 0.029);
      g.egg("*3e4349", x, 0.757, 0.01, 0.045, 0.134, 0.051);
    }
    g.part = s < 0 ? 6 : 7;
    g.shell(legs, [
      [0.493, 0.075 * b, 0.074, leg],
      [0.587, 0.102 * b, 0.101, leg],
      [0.755, 0.113 * b, 0.137, leg],
      [0.886, 0.109 * b, 0.138, leg],
      [0.954, 0.089 * b, 0.092, leg],
    ]);
    if (tech || beast || undead)
      g.egg(suit, leg + s * 0.062, 0.726, 0.026, 0.075 * b, 0.194, 0.097);
    g.part = s < 0 ? 8 : 9;
    const boot = mark
      ? blue
      : nolan
        ? snow
        : beast
          ? black
          : tech
            ? silver
            : royal
              ? red
              : immortal
                ? gold
                : cecil
                  ? black
                  : eve
                    ? pink
                    : legs;
    g.egg(
      armor ? accent : legs,
      leg,
      0.515,
      0.004,
      0.084 * b,
      0.084,
      0.088 * b,
    );
    g.shell(boot, [
      [0.057, 0.071 * b, 0.068, leg],
      [0.146, 0.062 * b, 0.068, leg],
      [0.36, 0.09 * b, 0.104, leg, -0.021],
      [0.466, 0.081 * b, 0.086, leg],
      [0.5, 0.071 * b, 0.071, leg],
    ]);
    g.bootDetails(boot, leg, b);
    g.egg(boot, leg, 0.076, 0.066, 0.083 * b, 0.074, 0.154);
    if (armor || beast) g.egg(suit, leg, 0.505, 0.074, 0.083 * b, 0.108, 0.033);
    if (!nolan && (royal || imperial || bot || tech))
      g.rod(accent, [leg, 0.369, 0], [leg, 0.399, 0], 0.099 * b, 0.099 * b, 12);
    g.part = 0;
    if (royal) {
      g.egg("e5dac8", s * 0.286, 1.565, -0.019, 0.221, 0.21, 0.253);
      for (let i = 0; i < 32; i++) {
        const a = i * 2.4;
        g.egg(
          i % 3 ? "ede3d3" : "cdbca7",
          s * (0.303 + 0.156 * Math.sin(a)),
          1.53 + 0.147 * Math.cos(a),
          0.114 + 0.061 * Math.cos(a * 3),
          0.068,
          0.116,
          0.093,
          0.44,
          0,
          -0.27 * s,
        );
      }
    }
    if (immortal) {
      g.rod(snow, [0, 1.545, 0.179], [s * 0.289, 1.542, 0.129], 0.024);
      g.rod(snow, [s * 0.191, 1.545, 0.179], [s * 0.238, 1.25, 0.12], 0.018);
    }
    if (cecil) {
      g.rod(
        "333444",
        [s * 0.147 * b, 1.581, 0.105],
        [0, 1.301, 0.186],
        0.051,
        0.023,
      );
    }
  }
  if (!slim && !nolan && imperial && !royal) {
    for (const s of [-1, 1])
      g.rod(accent, [0, 1.461, 0.199], [s * 0.276 * b, 1.591, 0.112], 0.018);
  }
  if (nolan || royal || eve || dark)
    g.fabric(
      nolan || royal ? red : eve ? "ffb1c6" : "2e2641",
      eve ? 0.674 : 1.38,
      dark ? 0.41 : 0.227,
      dark,
    );
  if (cecil) {
    g.rod(whiteShirt, [0, 1.625, 0.128], [0, 1.332, 0.179], 0.091, 0.002);
    g.rod(wine, [0, 1.618, 0.21], [0, 1.337, 0.194], 0.021, 0.011);
  } else if (eve) {
    g.egg(snow, 0, 1.477, 0.183, 0.09, 0.09, 0.018);
    for (let j = 0; j < 3; j++)
      g.loop("b61459", 0, 1.477, 0.203, 0.074, 0.028, 0.004, (j * Math.PI) / 3);
  } else if (mark || immortal) {
    g.shell(gold, [
      [1.05, 0.014, 0.02, 0, 0.15],
      [1.198, 0.134, 0.031, 0, 0.15],
      [1.432, 0.19, 0.032, 0, 0.158],
      [1.49, 0.261, 0.039, 0, 0.16],
      [1.582, 0.171, 0.048, 0, 0.114],
      [1.621, 0.085, 0.038, 0, 0.092],
    ]);
    if (mark)
      for (const s of [-1, 1])
        g.rod(
          blue,
          [s * 0.23, 1.408, 0.132],
          [s * 0.15, 1.42, 0.193],
          0.022,
          0.017,
        );
    g.rod(
      mark ? blue : snow,
      [-0.181, 1.408, 0.201],
      [0.181, 1.408, 0.201],
      0.018,
    );
  } else if (imperial) {
    const badge = nolan ? red : royal ? "c1b7ab" : gray;
    g.egg(
      badge,
      0,
      1.435,
      0.185,
      nolan ? 0.155 : 0.104,
      nolan ? 0.148 : 0.095,
      0.023,
    );
    if (nolan) {
      g.rod(snow, [0, 1.381, 0.21], [0, 1.577, 0.21], 0.016);
      g.rod(red, [0, 1.502, 0.178], [0, 1.646, 0.124], 0.044);
    } else g.rod(suit, [0, 1.338, 0.208], [0, 1.526, 0.208], 0.011);
    g.rod(badge, [0, 1.08, 0.153], [0, 1.331, 0.172], nolan ? 0.059 : 0.019);
    if (nolan)
      g.shell(red, [
        [1.566, 0.289, 0.157],
        [1.599, 0.312, 0.152],
        [1.661, 0.113, 0.117],
        [1.727, 0.102, 0.107],
      ]);
  } else if (beast) {
    g.egg("*cea24d", 0, 0.992, 0.143, 0.115, 0.104, 0.041);
    g.rod("*be9749", [0, 1.04, 0.153], [0, 0.774, 0.174], 0.064, 0.051);
    for (const s of [-1, 1])
      g.rod(
        red,
        [s * 0.338, 1.585, 0.11],
        [s * 0.167, 1.44, 0.164],
        0.065,
        0.051,
      );
  } else if (tech || bot) {
    for (let j = 0; j < 4; j++)
      g.rod(
        suit,
        [0, 1.092 + j * 0.068, 0],
        [0, 1.14 + j * 0.068, 0],
        0.173,
        0.185,
        16,
      );
    if (tech) g.egg("+44efab", 0, 1.496, 0.203, 0.029, 0.034, 0.009);
  } else if (dark) {
    for (const s of [-1, 1])
      g.rod(accent, [s * 0.241, 1.524, 0.144], [0, 1.381, 0.197], 0.03, 0.014);
  } else if (allen) {
    for (const s of [-1, 1])
      g.rod("23694a", [s * 0.117, 1.638, 0.069], [0, 1.564, 0.154], 0.027);
    g.rod("1c5945", [0, 1.083, 0.168], [0, 1.562, 0.194], 0.022);
    for (const s of [-1, 1])
      g.rod("225041", [s * 0.269, 1.527, 0.122], [0, 1.372, 0.198], 0.024);
  }
  face(g, id, skin, hair);
  return g.finish();
}
const whiteShirt = "ecebdf";
