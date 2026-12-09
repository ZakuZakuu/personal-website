const layouts = {
  ordered: [
    { id: 7, keys: [101, 104, 108] },
    { id: 8, keys: [110, 113, 116, 118] },
  ],
  unclustered: [
    { id: 7, keys: [101, 104, 108, 113] },
    { id: 8, keys: [110, 116, 118] },
  ],
};

export type Layout = keyof typeof layouts;

export function traceSparseLookup(layout: Layout, key: number) {
  const pages = layouts[layout];
  const selected = pages.findLast((page) => page.keys[0] <= key);
  const actual = pages.find((page) => page.keys.includes(key));
  return { pages, selected, actual, found: selected !== undefined && selected === actual };
}
